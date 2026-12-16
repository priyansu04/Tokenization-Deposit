package com.tokens.service;

import com.tokens.model.BurnRequest;
import com.tokens.model.MintRequest;
import com.tokens.model.TransferRequest;
import com.tokens.model.TransactionRecord;
import com.tokens.repository.TransactionRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class TokenService {

    private final WebClient client;
    private final String token;
    private final String mintProp;
    private final String userId;
    private final TransactionRepository txRepo;

    public TokenService(
        @Value("${canton.ledger.url}") String ledgerUrl,
        @Value("${canton.package.id}") String pkg,
        @Value("${canton.user.id}")    String userId,
        TransactionRepository txRepo
    ) {
        this.client   = WebClient.builder().baseUrl(ledgerUrl).build();
        this.token    = pkg + ":Token:Token";
        this.mintProp = pkg + ":Token:MintProposal";
        this.userId   = userId;
        this.txRepo   = txRepo;
    }

    @PostConstruct
    public void allocateParties() {
            allocate("UAE_BANK");
            allocate("SG_BANK");
    }

    private void allocate(String name) {
        try {
            client.post()
                .uri("/v2/parties")
                .header("Content-Type", "application/json")
                .bodyValue(Map.of(
                    "partyIdHint",  name,
                    "displayName",  name,
                    "localMetadata", Map.of("resourceVersion", "", "annotations", Map.of())
                ))
                .retrieve()
                .bodyToMono(Map.class)
                .block();
            System.out.println("✅ Allocated party: " + name);
        } catch (Exception e) {
            System.out.println("ℹ️  Party already exists or could not allocate: " + name);
        }
    }

    public List<Map> getParties() {
        Map response = client.get()
            .uri("/v2/parties")
            .retrieve()
            .bodyToMono(Map.class)
            .block();

        if (response == null) return Collections.emptyList();
        Object details = response.get("partyDetails");
        if (!(details instanceof List)) return Collections.emptyList();

        // filter out the sandbox:: system party
        return ((List<Map>) details).stream()
            .filter(p -> {
                String party = (String) p.get("party");
                return party != null && !party.startsWith("sandbox::");
            })
            .collect(Collectors.toList());
    }

    public Map mint(MintRequest req) {
        Map<String, Object> cmd = Map.of(
            "CreateAndExerciseCommand", Map.of(
                "templateId", mintProp,
                "createArguments", Map.of(
                    "issuer", req.issuer,
                    "owner",  req.owner,
                    "amount", req.amount
                ),
                "choice", "Mint",
                "choiceArgument", Map.of()
            )
        );
        Map result = submitAndWait(List.of(req.issuer), List.of(cmd));
        Map extracted = extractCreatedContractId(result);
        TransactionRecord saved = txRepo.save(new TransactionRecord("MINT", (String) extracted.get("contractId"),
            req.issuer, req.owner, null, req.amount, "COMPLETED",
            req.uetr, req.payerAccountId, req.payeeAccountId, req.bankTxId, req.senderBank, req.receiverBank));
        System.out.println("✅ Saved MINT tx id=" + saved.getId() + " owner=" + req.owner + " amount=" + req.amount);
        return extracted;
    }

    public Map burn(BurnRequest req) {
        Map<String, Object> cmd = Map.of(
            "ExerciseCommand", Map.of(
                "templateId",     token,
                "contractId",     req.contractId,
                "choice",         "Burn",
                "choiceArgument", Map.of("burnAmount", req.amount)
            )
        );
        Map result = submitAndWait(List.of(req.owner), List.of(cmd));
        txRepo.save(new TransactionRecord("BURN", req.contractId, null, req.owner, null, req.amount, "COMPLETED",
            req.uetr, req.payerAccountId, req.payeeAccountId, req.bankTxId, req.senderBank, req.receiverBank));
        return result;
    }

    public Map transfer(TransferRequest req) {
        Map<String, Object> cmd = Map.of(
            "ExerciseCommand", Map.of(
                "templateId",     token,
                "contractId",     req.contractId,
                "choice",         "Transfer",
                "choiceArgument", Map.of(
                    "newOwner",      req.newOwner,
                    "transferAmount", req.amount
                )
            )
        );
        Map result = submitAndWait(List.of(req.owner, req.newOwner), List.of(cmd));
        Map extracted = extractCreatedContractId(result);
        txRepo.save(new TransactionRecord("TRANSFER", req.contractId, null, req.owner, req.newOwner, req.amount, "COMPLETED",
            req.uetr, req.payerAccountId, req.payeeAccountId, req.bankTxId, req.senderBank, req.receiverBank));
        return extracted;
    }

    @SuppressWarnings("unchecked")
    private Map extractCreatedContractId(Map result) {
        try {
            Map transaction = (Map) result.get("transaction");
            List<Map> events = (List<Map>) transaction.get("events");
            for (Map event : events) {
                Map created = (Map) event.get("CreatedEvent");
                if (created != null) {
                    String contractId = (String) created.get("contractId");
                    Map createArg   = (Map) created.get("createArgument");
                    return Map.of(
                        "contractId", contractId,
                        "issuer",     createArg.get("issuer"),
                        "owner",      createArg.get("owner"),
                        "amount",     createArg.get("amount")
                    );
                }
            }
        } catch (Exception ignored) {}
        return result;
    }

    private Map submitAndWait(List<String> actAs, List<Map<String, Object>> commands) {
        Map<String, Object> body = Map.of(
            "commands", Map.of(
                "commandId", UUID.randomUUID().toString(),
                "userId",    userId,
                "actAs",     actAs,
                "commands",  commands
            )
        );
        return post("/v2/commands/submit-and-wait-for-transaction", body);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getBalance(String party) {
        Map<String, Object> body = Map.of(
            "filter", Map.of(
                "filtersByParty", Map.of(
                    party, Map.of(
                        "cumulative", List.of(Map.of(
                            "wildcardFilter", Map.of(
                                "includeCreatedEventBlob", false
                            )
                        ))
                    )
                )
            )
        );

        try {
            List<Map> chunks = client.post()
                .uri("/v2/state/active-contracts")
                .header("Content-Type", "application/json")
                .bodyValue(body)
                .retrieve()
                .bodyToFlux(Map.class)
                .collectList()
                .block();

            long total = 0;
            if (chunks != null) {
                for (Map chunk : chunks) {
                    List<Map> events = (List<Map>) chunk.get("activeContracts");
                    if (events == null) continue;
                    for (Map event : events) {
                        Map created = (Map) event.get("CreatedEvent");
                        if (created == null) created = event;
                        Map createArg = (Map) created.get("createArgument");
                        if (createArg == null) continue;
                        Object amt = createArg.get("amount");
                        if (amt != null) {
                            try { total += Long.parseLong(amt.toString()); } catch (Exception ignored) {}
                        }
                    }
                }
            }
            return Map.of("party", party, "balance", total);
        } catch (Exception e) {
            System.out.println("=== ERROR: " + e.getMessage());
            return Map.of("party", party, "balance", 0, "error", e.getMessage());
        }
    }

    public List<Map<String, Object>> getTransactions(String party) {
        // try exact match first, fall back to partial match
        List<TransactionRecord> txs = txRepo.findByOwnerOrNewOwnerOrderByCreatedAtDesc(party, party);
        if (txs.isEmpty()) {
            txs = txRepo.findByPartyContaining(party);
        }
        return txs.stream()
            .map(tx -> {
                Map<String, Object> entry = new java.util.LinkedHashMap<>();
                entry.put("id", tx.getId());
                entry.put("type", tx.getType());
                entry.put("contractId", tx.getContractId());
                entry.put("issuer", tx.getIssuer());
                entry.put("owner", tx.getOwner());
                entry.put("newOwner", tx.getNewOwner());
                entry.put("amount", tx.getAmount());
                entry.put("createdAt", tx.getCreatedAt());
                return entry;
            })
            .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getAllActiveContracts() {
        return Collections.emptyList();
    }

    public void deleteAllTransactions() {
        txRepo.deleteAll();
    }

    public List<Map<String, Object>> getAllTransactions() {
        return txRepo.findAll().stream()
            .map(tx -> {
                Map<String, Object> entry = new java.util.LinkedHashMap<>();
                entry.put("id", tx.getId());
                entry.put("type", tx.getType());
                entry.put("contractId", tx.getContractId());
                entry.put("issuer", tx.getIssuer());
                entry.put("owner", tx.getOwner());
                entry.put("newOwner", tx.getNewOwner());
                entry.put("amount", tx.getAmount());
                entry.put("createdAt", tx.getCreatedAt());
                return entry;
            })
            .collect(Collectors.toList());
    }

    private Map post(String path, Map<String, Object> body) {
        return client.post()
            .uri(path)
            .header("Content-Type", "application/json")
            .bodyValue(body)
            .retrieve()
            .onStatus(status -> status.isError(), response ->
                response.bodyToMono(String.class).map(err -> new RuntimeException("Ledger error: " + err))
            )
            .bodyToMono(Map.class)
            .block();
    }
}










