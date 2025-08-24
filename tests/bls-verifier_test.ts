import { Clarinet, Tx, Chain, Account, types } from 'https://deno.land/x/clarinet@v1.0.6/index.ts';
import { assertEquals } from 'https://deno.land/std@0.170.0/testing/asserts.ts';

Clarinet.test({
  name: "Ensure BLS public key registration works correctly",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const publicKey = '0x1234567890abcdef';
    const signatureType = 'standard-bls';

    const block = chain.mineBlock([
      Tx.contractCall('bls-verifier', 'register-public-key', 
        [types.buff(publicKey), types.utf8(signatureType)], 
        deployer.address)
    ]);

    assertEquals(block.receipts.length, 1);
    block.receipts[0].result.expectOk().expectBool(true);
  }
});

Clarinet.test({
  name: "Prevent duplicate public key registration",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const publicKey = '0x1234567890abcdef';
    const signatureType = 'standard-bls';

    const block = chain.mineBlock([
      Tx.contractCall('bls-verifier', 'register-public-key', 
        [types.buff(publicKey), types.utf8(signatureType)], 
        deployer.address),
      Tx.contractCall('bls-verifier', 'register-public-key', 
        [types.buff(publicKey), types.utf8(signatureType)], 
        deployer.address)
    ]);

    assertEquals(block.receipts.length, 2);
    block.receipts[0].result.expectOk().expectBool(true);
    block.receipts[1].result.expectErr().expectUint(101);  // ERR-PUBLIC-KEY-EXISTS
  }
});

Clarinet.test({
  name: "Signature verification handles invalid signature",
  async fn(chain: Chain, accounts: Map<string, Account>) {
    const deployer = accounts.get('deployer')!;
    const publicKey = '0x1234567890abcdef';
    const signatureType = 'standard-bls';
    const message = '0x0000000000000000000000000000000000000000000000000000000000000000';
    const signature = '0x0000000000000000000000000000000000000000000000000000000000000000';

    // First register a public key
    const registerBlock = chain.mineBlock([
      Tx.contractCall('bls-verifier', 'register-public-key', 
        [types.buff(publicKey), types.utf8(signatureType)], 
        deployer.address)
    ]);

    // Then attempt verification
    const verifyBlock = chain.mineBlock([
      Tx.contractCall('bls-verifier', 'verify-bls-signature', 
        [types.buff(message), types.buff(signature), types.buff(publicKey)], 
        deployer.address)
    ]);

    assertEquals(verifyBlock.receipts.length, 1);
    // In this placeholder implementation, a signature of all zeros would fail
    verifyBlock.receipts[0].result.expectErr();
  }
});