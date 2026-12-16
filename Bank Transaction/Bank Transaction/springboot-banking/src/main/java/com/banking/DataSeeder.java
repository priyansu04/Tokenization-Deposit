package com.banking;

import com.banking.model.Account;
import com.banking.repository.AccountRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final AccountRepository accountRepository;

    public DataSeeder(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Override
    public void run(String... args) {
        if (accountRepository.count() > 0) return;

        accountRepository.save(new Account("AE-0412-9871", "Mohammed Al Rashid",  500000.0, "bank_c", "Emirates NBD", "UAE",       "AED"));
        accountRepository.save(new Account("AE-0412-9871-RSV", "Reserve Account",      0.0, "bank_c", "Emirates NBD", "UAE",       "AED"));
        accountRepository.save(new Account("AE-0412-9871-STL", "Settlement Account",   0.0, "bank_c", "Emirates NBD", "UAE",       "AED"));
        accountRepository.save(new Account("SG-7731-4402", "Priya Subramaniam",   200000.0, "bank_d", "DBS Bank",     "Singapore", "SGD"));
        accountRepository.save(new Account("SG-7731-4402-RSV", "Reserve Account",      0.0, "bank_d", "DBS Bank",     "Singapore", "SGD"));
        accountRepository.save(new Account("SG-7731-4402-STL", "Settlement Account",   0.0, "bank_d", "DBS Bank",     "Singapore", "SGD"));
    }
}
