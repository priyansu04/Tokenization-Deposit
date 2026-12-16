package com.banking.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.List;
import java.util.Map;

@Component
public class TokenClient {

    private final WebClient client;

    public TokenClient(@Value("${token.service.url}") String baseUrl) {
        this.client = WebClient.builder().baseUrl(baseUrl).build();
    }

    @SuppressWarnings("unchecked")
    public String getPartyId(String displayName) {
        try {
            List<Map> parties = client.get()
                .uri("/api/token/parties")
                .retrieve()
                .bodyToFlux(Map.class)
                .collectList()
                .block();
            if (parties != null) {
                for (Map p : parties) {
                    String name = (String) p.get("displayName");
                    String party = (String) p.get("party");
                    if (displayName.equals(name) || (party != null && party.startsWith(displayName + "::")))
                        return party;
                }
            }
        } catch (Exception e) {
            System.out.println("Could not resolve party ID for " + displayName + ": " + e.getMessage());
        }
        return displayName;
    }

    public Map mint(String issuer, String owner, String amount, String uetr, String payerAccountId, String payeeAccountId, String bankTxId, String senderBank, String receiverBank) {
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("issuer", issuer); body.put("owner", owner); body.put("amount", amount);
        body.put("uetr", uetr); body.put("payerAccountId", payerAccountId); body.put("payeeAccountId", payeeAccountId);
        body.put("bankTxId", bankTxId); body.put("senderBank", senderBank); body.put("receiverBank", receiverBank);
        return post("/api/token/mint", body);
    }

    public Map transfer(String contractId, String owner, String newOwner, String amount, String uetr, String payerAccountId, String payeeAccountId, String bankTxId, String senderBank, String receiverBank) {
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("contractId", contractId); body.put("owner", owner); body.put("newOwner", newOwner); body.put("amount", amount);
        body.put("uetr", uetr); body.put("payerAccountId", payerAccountId); body.put("payeeAccountId", payeeAccountId);
        body.put("bankTxId", bankTxId); body.put("senderBank", senderBank); body.put("receiverBank", receiverBank);
        return post("/api/token/transfer", body);
    }

    public Map burn(String contractId, String owner, String amount, String uetr, String payerAccountId, String payeeAccountId, String bankTxId, String senderBank, String receiverBank) {
        Map<String, Object> body = new java.util.LinkedHashMap<>();
        body.put("contractId", contractId); body.put("owner", owner); body.put("amount", amount);
        body.put("uetr", uetr); body.put("payerAccountId", payerAccountId); body.put("payeeAccountId", payeeAccountId);
        body.put("bankTxId", bankTxId); body.put("senderBank", senderBank); body.put("receiverBank", receiverBank);
        return post("/api/token/burn", body);
    }

    private Map post(String uri, Object body) {
        return client.post()
            .uri(uri)
            .header("Content-Type", "application/json")
            .bodyValue(body)
            .retrieve()
            .onStatus(status -> status.isError(), response ->
                response.bodyToMono(String.class).map(err -> {
                    System.out.println("Token service error [" + uri + "]: " + err);
                    return new RuntimeException("Token service error: " + err);
                })
            )
            .bodyToMono(Map.class)
            .block();
    }
}
