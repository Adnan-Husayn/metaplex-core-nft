import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { 
  createV1, 
  mplCore,
  fetchAssetV1
} from '@metaplex-foundation/mpl-core';
import { 
  generateSigner, 
  keypairIdentity,
  createGenericFile
} from '@metaplex-foundation/umi';
import { irysUploader } from '@metaplex-foundation/umi-uploader-irys';
import { config } from './config';
import * as fs from 'fs';
import * as path from 'path';
import * as bs58 from 'bs58';

async function mintNFTWithUpload() {
  try {
    console.log('Starting NFT minting process with Arweave...\n');
    
    const umi = createUmi(config.rpcEndpoint);
    
    const privateKeyBytes = bs58.decode(config.privateKey);
    const keypair = umi.eddsa.createKeypairFromSecretKey(privateKeyBytes);
    
    umi.use(keypairIdentity(keypair))
       .use(mplCore())
       .use(irysUploader());

    console.log('Wallet loaded successfully');
    console.log('Wallet Address:', keypair.publicKey);
    console.log('Network:', config.network);
    console.log('');
    
    const balance = await umi.rpc.getBalance(keypair.publicKey);
    console.log('Wallet Balance:', Number(balance.basisPoints) / 1e9, 'SOL');
    
    if (Number(balance.basisPoints) < 0.1e9) {
      console.log('Error: Insufficient balance. Minimum 0.1 SOL required for upload and minting');
      console.log('   Get devnet SOL: solana airdrop 1', keypair.publicKey, '--url devnet');
      return;
    }
    console.log('');

    const metadataPath = path.join(__dirname, 'metadata', 'nft-metadata.json');
    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));

    console.log('Step 1: Uploading image to Arweave...');
    const imagePath = path.join(__dirname, 'metadata', 'image.png');
    let imageUri = '';
    
    if (fs.existsSync(imagePath)) {
      const imageBuffer = fs.readFileSync(imagePath);
      const imageFile = createGenericFile(imageBuffer, 'nft-image.png', {
        contentType: 'image/png'
      });
      
      const [uploadedImageUri] = await umi.uploader.upload([imageFile]);
      imageUri = uploadedImageUri;
      console.log('Image uploaded successfully');
      console.log('   URI:', imageUri);
    } else {
      console.log('Warning: No image.png found in metadata folder');
      imageUri = 'https://arweave.net/placeholder';
    }
    console.log('');

    console.log('Step 2: Uploading metadata to Arweave...');
    const fullMetadata = {
      name: metadata.name,
      symbol: metadata.symbol,
      description: metadata.description,
      image: imageUri,
      attributes: metadata.attributes || [],
      properties: {
        files: [
          {
            uri: imageUri,
            type: 'image/png'
          }
        ],
        category: 'image'
      }
    };

    const metadataUri = await umi.uploader.uploadJson(fullMetadata);
    console.log('Metadata uploaded successfully');
    console.log('   URI:', metadataUri);
    console.log('');

    console.log('Step 3: Minting NFT...');
    const assetSigner = generateSigner(umi);
    
    console.log('   Asset Address:', assetSigner.publicKey);
    console.log('   Owner:', keypair.publicKey);
    console.log('');

    const tx = await createV1(umi, {
      asset: assetSigner,
      name: metadata.name,
      uri: metadataUri, 
    }).sendAndConfirm(umi);

    console.log('NFT Minted Successfully with Full Metadata');
    console.log('');
    console.log('Details:');
    console.log('   Asset Address:', assetSigner.publicKey);
    console.log('   Owner Address:', keypair.publicKey);
    console.log('   Transaction Signature:', bs58.encode(tx.signature));
    console.log('   Image URI:', imageUri);
    console.log('   Metadata URI:', metadataUri);
    console.log('');

    
    try {
      const asset = await fetchAssetV1(umi, assetSigner.publicKey);
      console.log('Asset Verified On-Chain:');
      console.log('   Name:', asset.name);
      console.log('   URI:', asset.uri);
      console.log('   Owner:', asset.owner);
    } catch (e) {
      console.log('Note: Asset verification pending...');
    }

    console.log('');
    console.log(`View on Solana Explorer (${config.network}):`);
    console.log(`   https://explorer.solana.com/address/${assetSigner.publicKey}?cluster=${config.network}`);
    console.log('');
    console.log(`Transaction Details:`);
    console.log(`   https://explorer.solana.com/tx/${bs58.encode(tx.signature)}?cluster=${config.network}`);
    console.log('');
    console.log('Note: NFT should now display properly with image and symbol');
    console.log('   Wait 1-2 minutes, then check Phantom wallet and Solana Explorer.');

  } catch (error) {
    console.error('Error:', error);
    if (error instanceof Error) {
      console.error('Error message:', error.message);
    }
    process.exit(1);
  }
}

mintNFTWithUpload();