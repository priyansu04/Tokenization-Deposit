package com.banking.service;

import com.banking.model.Account;
import com.banking.model.LedgerEntry;
import com.banking.model.TransactionRecord;
import com.banking.repository.LedgerEntryRepository;
import com.banking.repository.TransactionRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class SettlementService {

    private static final long STEP_DELAY = 3500;

    private final TransactionRepository transactionRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final TokenClient tokenClient;

    public SettlementService(TransactionRepository transactionRepository,
                             LedgerEntryRepository ledgerEntryRepository,
                             TokenClient tokenClient) {
        this.transactionRepository = transactionRepository;
        this.ledgerEntryRepository = ledgerEntryRepository;
        this.tokenClient = tokenClient;
    }

    private void saveLedger(String uetr, String bank, String accountType, String debitCredit,
                            double amount, String currency, String description) {
        ledgerEntryRepository.save(new LedgerEntry(uetr, bank, accountType, debitCredit, amount, currency, description));
    }

    private void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
    }

    @Async
    public void settle(TransactionRecord tx, Account payer, Account payee,
                       double amount, double convertedAmount, boolean isTokenSettlement) {
        String uetr = tx.getUetr();
        try {
            sleep(STEP_DELAY);
            saveLedger(uetr, payer.getBankName(), "RESERVE", "DEBIT", amount, payer.getCurrency(),
                "FX conversion: " + payer.getCurrency() + " → " + payee.getCurrency());
            saveLedger(uetr, payer.getBankName(), "SETTLEMENT", "CREDIT", convertedAmount, payee.getCurrency(),
                "Post-FX funds in settlement account");
            tx.setStatus("MONEY_MOVED_TO_SETTLEMENT");
            transactionRepository.save(tx);

            if (isTokenSettlement) {
                sleep(STEP_DELAY);
                settleOnChain(tx, convertedAmount);
            }

            sleep(STEP_DELAY);
            saveLedger(uetr, payee.getBankName(), "SETTLEMENT", "DEBIT", convertedAmount, payee.getCurrency(),
                "Funds received in settlement from " + payer.getBankName());
            saveLedger(uetr, payee.getBankName(), "RESERVE", "CREDIT", convertedAmount, payee.getCurrency(),
                "Funds moved to reserve for beneficiary credit");
            tx.setStatus("MONEY_RECEIVED_IN_B_SETTLEMENT");
            transactionRepository.save(tx);

            sleep(STEP_DELAY);
            saveLedger(uetr, payee.getBankName(), "RESERVE", "DEBIT", convertedAmount, payee.getCurrency(),
                "Funds released from reserve to beneficiary");
            saveLedger(uetr, payee.getBankName(), "CLIENT", "CREDIT", convertedAmount, payee.getCurrency(),
                "Transfer received from " + payer.getHolder() + " (" + payer.getAccountId() + ")");
            tx.setStatus("CLIENT_CREDITED");
            transactionRepository.save(tx);

            sleep(STEP_DELAY);
            tx.setStatus("COMPLETED");
            transactionRepository.save(tx);

        } catch (Exception e) {
            System.out.println("Settlement failed for UETR " + uetr + ": " + e.getMessage());
        }
    }

    private void settleOnChain(TransactionRecord tx, double convertedAmount) {
        String amount = new java.math.BigDecimal(convertedAmount)
            .setScale(10, java.math.RoundingMode.HALF_UP)
            .stripTrailingZeros()
            .toPlainString();
        try {
            String senderParty   = tokenClient.getPartyId(tx.getPayerCountry().equals("UAE") ? "UAE_BANK" : "SG_BANK");
            String receiverParty = tokenClient.getPartyId(tx.getPayerCountry().equals("UAE") ? "SG_BANK"  : "UAE_BANK");

            tx.setStatus("MINTED");
            transactionRepository.save(tx);
            Map mintResult = tokenClient.mint(senderParty, senderParty, amount, tx.getUetr(),
                tx.getPayerAccountId(), tx.getPayeeAccountId(), tx.getUetr(), tx.getPayerBank(), tx.getPayeeBank());
            String mintContractId = (String) mintResult.get("contractId");
            sleep(STEP_DELAY);

            tx.setStatus("TOKEN_TRANSFERRED");
            transactionRepository.save(tx);
            Map transferResult = tokenClient.transfer(mintContractId, senderParty, receiverParty, amount, tx.getUetr(),
                tx.getPayerAccountId(), tx.getPayeeAccountId(), tx.getUetr(), tx.getPayerBank(), tx.getPayeeBank());
            String transferContractId = (String) transferResult.get("contractId");
            sleep(STEP_DELAY);

            tx.setStatus("BURNED");
            transactionRepository.save(tx);
            tokenClient.burn(transferContractId, receiverParty, amount, tx.getUetr(),
                tx.getPayerAccountId(), tx.getPayeeAccountId(), tx.getUetr(), tx.getPayerBank(), tx.getPayeeBank());
            sleep(STEP_DELAY);

        } catch (Exception e) {
            System.out.println("Token settlement failed for UETR " + tx.getUetr() + ": " + e.getMessage());
        }
    }
}
