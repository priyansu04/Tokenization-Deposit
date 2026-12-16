package com.tokens.controller;

import com.tokens.model.BurnRequest;
import com.tokens.model.MintRequest;
import com.tokens.model.TransferRequest;
import com.tokens.service.TokenService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/token")
public class TokenController {

    private final TokenService tokenService;

    public TokenController(TokenService tokenService) {
        this.tokenService = tokenService;
    }

    @GetMapping("/parties")
    public ResponseEntity<List<Map>> parties() {
        return ResponseEntity.ok(tokenService.getParties());
    }

    @PostMapping("/mint")
    public ResponseEntity<Map> mint(@RequestBody MintRequest req) {
        return ResponseEntity.ok(tokenService.mint(req));
    }

    @PostMapping("/burn")
    public ResponseEntity<Map> burn(@RequestBody BurnRequest req) {
        return ResponseEntity.ok(tokenService.burn(req));
    }

    @PostMapping("/transfer")
    public ResponseEntity<Map> transfer(@RequestBody TransferRequest req) {
        return ResponseEntity.ok(tokenService.transfer(req));
    }

    @GetMapping("/balance/{party}")
    public ResponseEntity<Map> balance(@PathVariable String party) {
        return ResponseEntity.ok(tokenService.getBalance(party));
    }

    @GetMapping("/contracts")
    public ResponseEntity<List<Map<String, Object>>> activeContracts() {
        return ResponseEntity.ok(tokenService.getAllActiveContracts());
    }

    @DeleteMapping("/transactions/cleanup")
    public ResponseEntity<Void> cleanup() {
        tokenService.deleteAllTransactions();
        return ResponseEntity.ok().build();
    }

    @GetMapping("/transactions/all")
    public ResponseEntity<List<Map<String, Object>>> allTransactions() {
        return ResponseEntity.ok(tokenService.getAllTransactions());
    }

    @GetMapping("/transactions/{party}")
    public ResponseEntity<List<Map<String, Object>>> transactions(@PathVariable String party) {
        return ResponseEntity.ok(tokenService.getTransactions(party));
    }
}











