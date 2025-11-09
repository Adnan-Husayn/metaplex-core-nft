import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import {
  createV1,
  mplCore,
  fetchAssetV1
} from '@metaplex-foundation/mpl-core';
import {
  generateSigner,
  keypairIdentity,
  publicKey
} from '@metaplex-foundation/umi';
import { config } from './config';
import * as fs from 'fs';
import * as path from 'path';
import * as bs58 from 'bs58';

async function mintNFT() {
  try {
    console.log('Starting NFT minting process...\n');

    const umi = createUmi(config.rpcEndpoint);
    
    const privateKeyBytes = bs58.decode(config.privateKey);
    const keypair = umi.eddsa.createKeypairFromSecretKey(privateKeyBytes);
    umi.use(keypairIdentity(keypair))
      .use(mplCore());

    console.log('Wallet loaded successfully');
    console.log('Wallet Address:', keypair.publicKey);
    console.log('Network:', config.network);
    console.log('');


    const metadataPath = path.join(__dirname, 'metadata', 'nft-metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));


    const imageUri = "https://arweave.net/placeholder";

    console.log('NFT Metadata:');
    console.log(`   Name: ${metadata.name}`);
    console.log(`   Symbol: ${metadata.symbol}`);
    console.log(`   Description: ${metadata.description}`);
    console.log('');


    const metadataUri = `{"name":"${metadata.name}","symbol":"${metadata.symbol}","description":"${metadata.description}"}`;

    console.log('Metadata size:', metadataUri.length, 'characters');
    console.log('');


    const assetSigner = generateSigner(umi);

    console.log('Minting NFT to your wallet...');
    console.log('   Asset Address:', assetSigner.publicKey);
    console.log('   Owner:', keypair.publicKey);
    console.log('');


    const tx = await createV1(umi, {
      asset: assetSigner,
      name: metadata.name,
      uri: metadataUri,
    }).sendAndConfirm(umi);

    console.log('NFT Minted Successfully!');
    console.log('');
    console.log('Details:');
    console.log('   Asset Address:', assetSigner.publicKey);
    console.log('   Owner Address:', keypair.publicKey);
    console.log('   Transaction Signature:', bs58.encode(tx.signature));
    console.log('');


    try {
      const asset = await fetchAssetV1(umi, assetSigner.publicKey);
      console.log('Asset Verified On-Chain:');
      console.log('   Name:', asset.name);
      console.log('   Owner:', asset.owner);
    } catch (e) {
      console.log('Note: Could not fetch asset details (might take a moment to propagate)');
    }

    console.log('');
    console.log(`View on Solana Explorer (${config.network}):`);
    console.log(`   Asset: https://explorer.solana.com/address/${assetSigner.publicKey}?cluster=${config.network}`);
    console.log(`   Transaction: https://explorer.solana.com/tx/${bs58.encode(tx.signature)}?cluster=${config.network}`);
    console.log('');
    console.log('Note: Upload to Arweave/IPFS required for image display');
    console.log('   NFT currently has basic metadata without embedded images.');

  } catch (error) {
    console.error('Error minting NFT:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
    }
    process.exit(1);
  }
}

mintNFT();