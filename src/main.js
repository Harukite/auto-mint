#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { ethers } = require('ethers');

// 颜色工具函数
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m'
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function success(text) {
  return colorize(text, 'green');
}

function error(text) {
  return colorize(text, 'red');
}

function warning(text) {
  return colorize(text, 'yellow');
}

function info(text) {
  return colorize(text, 'cyan');
}

function highlight(text) {
  return colorize(text, 'bright');
}

function dim(text) {
  return colorize(text, 'gray');
}

// 简化的配置加载
function loadConfig() {
  const envPath = path.join(__dirname, '../.env');
  const config = {};
  
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      if (line.trim() && !line.startsWith('#')) {
        const [key, value] = line.split('=', 2);
        if (key && value) {
          config[key.trim()] = value.trim();
        }
      }
    });
  }
  
  return {
    rpcUrl: config.RPC_URL || 'https://eth.llamarpc.com',
    networkRetryAttempts: parseInt(config.NETWORK_RETRY_ATTEMPTS) || 3,
    networkRetryDelay: parseInt(config.NETWORK_RETRY_DELAY) || 1000,
    connectionTimeout: parseInt(config.CONNECTION_TIMEOUT) || 5000,
    gasLimit: parseInt(config.GAS_LIMIT) || 300000,
    retryAttempts: parseInt(config.RETRY_ATTEMPTS) || 3,
    retryDelayMin: parseInt(config.RETRY_DELAY_MIN) || 1000,
    retryDelayMax: parseInt(config.RETRY_DELAY_MAX) || 10000,
    batchMintCount: parseInt(config.BATCH_MINT_COUNT) || 1,
    mintIntervalMin: parseInt(config.MINT_INTERVAL_MIN) || 1,
    mintIntervalMax: parseInt(config.MINT_INTERVAL_MAX) || 30,
    logLevel: config.LOG_LEVEL || 'info'
  };
}

// 简化的日志
function log(message, type = 'info') {
  const timestamp = new Date().toISOString().substr(11, 8);
  if (type === 'error') {
    console.error(`${error('❌ ' + message)}`);
  } else if (type === 'success') {
    console.log(`${success('✅ ' + message)}`);
  } else if (type === 'warning') {
    console.log(`${warning('⚠️ ' + message)}`);
  } else if (type === 'info') {
    console.log(`${info(message)}`);
  } else {
    console.log(message);
  }
}

// 创建交互式界面
function createInterface() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

// 显示菜单
function showMenu() {
  console.log('\n' + colorize('='.repeat(50), 'cyan'));
  console.log(highlight('🎯 简化Auto Mint Tool - 交互式界面'));
  console.log(colorize('='.repeat(50), 'cyan'));
  console.log('请选择操作:');
  console.log(colorize('1.', 'yellow') + ' 执行mint');
  console.log(colorize('2.', 'yellow') + ' 查看合约配置');
  console.log(colorize('3.', 'yellow') + ' 查看钱包信息');
  console.log(colorize('4.', 'yellow') + ' 显示帮助');
  console.log(colorize('5.', 'yellow') + ' 退出');
  console.log(colorize('='.repeat(50), 'cyan'));
}

// 处理用户选择
async function handleUserChoice(choice, config, wallets, contracts) {
  switch (choice.trim()) {

      

    case '1':
      if (contracts.length === 0) {
        log('没有可用的合约配置', 'error');
        break;
      }
      const contractConfig = contracts[0];
      console.log(`${info('使用合约:')} ${highlight(contractConfig.name)}`);
      
      const results = await executeBatchMint(contractConfig, wallets, config);
      
      if (results.some(r => r.success)) {
        log('Mint操作完成!', 'success');
      } else {
        log('所有mint操作都失败了!', 'error');
      }
      break;
    case '2':
      console.log('\n' + highlight('📋 合约列表:'));
      contracts.forEach(contract => {
        console.log(`   ${success('✅')} ${highlight(contract.name)}: ${info(contract.address)} ${dim('(' + contract.type + ')')}`);
      });
      break;
          case '3':
      console.log('\n' + highlight('💼 钱包列表:'));
      wallets.forEach((wallet, index) => {
        console.log(`   ${colorize((index + 1) + '.', 'yellow')} ${highlight('#' + wallet.originalIndex)} ${info(wallet.address)} ${dim('(' + wallet.balance + ' ETH)')}`);
      });
      break;
    case '4':
      showHelp();
      break;
      
    case '5':
      console.log(success('👋 再见!'));
      process.exit(0);
      break;
      
    default:
      log('无效选择，请输入 1-5', 'error');
      break;
  }
}

// 交互式主循环
async function interactiveMode(config, wallets, contracts) {
  const rl = createInterface();
  
  console.log('\n' + success('网络连接成功，进入交互式模式...'));
  
  const runInteractive = async () => {
    showMenu();
    
    return new Promise((resolve) => {
      rl.question(colorize('请输入选择 (1-5): ', 'yellow'), async (choice) => {
        try {
          await handleUserChoice(choice, config, wallets, contracts);
          
          if (choice === '5') {
            rl.close();
            resolve();
            return;
          }
          
          rl.question(dim('\n按回车键继续...'), () => {
            resolve(runInteractive());
          });
        } catch (error) {
          log(`操作失败: ${error.message}`, 'error');
          rl.question(dim('\n按回车键继续...'), () => {
            resolve(runInteractive());
          });
        }
      });
    });
  };
  
  await runInteractive();
}

// 加载钱包
async function loadWallets(config) {
  const walletsPath = path.join(__dirname, '../configs/wallets.txt');
  
  if (!fs.existsSync(walletsPath)) {
    throw new Error('找不到钱包文件: configs/wallets.txt');
  }

  const content = fs.readFileSync(walletsPath, 'utf8');
  const privateKeys = content
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && line.startsWith('0x'));

  if (privateKeys.length === 0) {
    throw new Error('wallets.txt中没有有效的私钥');
  }

  console.log(`${success('找到')} ${highlight(privateKeys.length)} ${success('个钱包私钥')}`);
  
  // 为每个私钥添加原始索引，然后打乱顺序
  const indexedKeys = privateKeys.map((key, index) => ({
    privateKey: key,
    originalIndex: index + 1  // 原始序号从1开始
  }));
  
  // 打乱私钥顺序
  for (let i = indexedKeys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexedKeys[i], indexedKeys[j]] = [indexedKeys[j], indexedKeys[i]];
  }
  
  console.log(success(`🔀 钱包私钥顺序已随机打乱`));
  
  return indexedKeys;
}

// 创建网络提供者
async function createProvider(config) {
  for (let attempt = 1; attempt <= config.networkRetryAttempts; attempt++) {
    try {
      const provider = new ethers.JsonRpcProvider(config.rpcUrl);
      
      await Promise.race([
        provider.getNetwork(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('连接超时')), config.connectionTimeout)
        )
      ]);
      
      log(success('网络连接成功!'));
      return provider;
    } catch (error) {
      log(`网络连接失败 (尝试 ${attempt}/${config.networkRetryAttempts}): ${error.message}`, 'error');
      
      if (attempt < config.networkRetryAttempts) {
        console.log(warning(`${config.networkRetryDelay/1000}秒后重试...`));
        await new Promise(resolve => setTimeout(resolve, config.networkRetryDelay));
      }
    }
  }
  
  throw new Error('网络连接失败，已达到最大重试次数');
}

// 初始化钱包
async function initializeWallets(indexedKeys, provider) {
  const wallets = [];
  
  for (let i = 0; i < indexedKeys.length; i++) {
    try {
      const keyData = indexedKeys[i];
      const wallet = new ethers.Wallet(keyData.privateKey, provider);
      const balance = await provider.getBalance(wallet.address);
      
      wallets.push({
        originalIndex: keyData.originalIndex,  // 保存原始序号
        currentIndex: i + 1,  // 当前显示序号
        wallet,
        address: wallet.address,
        balance: ethers.formatEther(balance),
        addressSuffix: wallet.address.slice(-6)  // 地址后6位
      });
      
      console.log(`${info('钱包')} ${highlight(keyData.originalIndex)} ${dim('(原序号)')}: ${info(wallet.address)} ${dim('(余额: ' + ethers.formatEther(balance) + ' ETH)')}`);
    } catch (error) {
      log(`钱包 ${keyData.originalIndex} 初始化失败: ${error.message}`, 'error');
    }
  }
  
  return wallets;
}

// 加载合约配置
function loadContracts() {
  const configsDir = path.join(__dirname, '../configs');
  const contracts = [];
  
  if (!fs.existsSync(configsDir)) {
    return contracts;
  }
  
  const files = fs.readdirSync(configsDir)
    .filter(file => file.endsWith('.json') && file !== 'wallets.json');
  
  for (const file of files) {
    try {
      const filePath = path.join(configsDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      const config = JSON.parse(content);
      
      if (config.enabled !== false) {
        contracts.push(config);
        console.log(`${success('加载合约:')} ${highlight(config.name)}`);
      }
    } catch (error) {
      log(`加载合约配置失败 ${file}: ${error.message}`, 'error');
    }
  }
  
  return contracts;
}

// 获取随机间隔
function getRandomInterval(min, max) {
  return Math.floor(Math.random() * (max - min + 1) + min) * 1000;
}

// 获取随机重试延迟
function getRandomRetryDelay(config) {
  return Math.floor(Math.random() * (config.retryDelayMax - config.retryDelayMin + 1) + config.retryDelayMin);
}

// 准备mint参数
function prepareParams(paramTemplate, walletAddress) {
  return paramTemplate.map(param => {
    if (typeof param === 'string') {
      return param
        .replace('{{WALLET_ADDRESS}}', walletAddress)
        .replace('{{AUTO_INCREMENT}}', Date.now().toString());
    }
    return param;
  });
}

// 执行单次mint
async function executeSingleMint(contractConfig, walletData, config) {
  const startTime = Date.now();
  let attempt = 0;

  while (attempt < config.retryAttempts) {
    attempt++;
    
    try {
      if (attempt > 1) {
        console.log(warning(`重试第 ${attempt - 1} 次...`));
      }

      const contract = new ethers.Contract(
        contractConfig.address,
        contractConfig.abi,
        walletData.wallet
      );

      const params = prepareParams(contractConfig.mint.params, walletData.address);
      
      const txOptions = {
        gasLimit: contractConfig.mint.gasLimit || config.gasLimit,
      };

      if (contractConfig.mint.value && contractConfig.mint.value !== "0") {
        txOptions.value = ethers.parseEther(contractConfig.mint.value);
      }

      console.log(`${info('调用')} ${highlight(contractConfig.mint.method)}${dim('(' + params.join(', ') + ')')}`);
      if (txOptions.value) {
        console.log(`${warning('支付:')} ${highlight(ethers.formatEther(txOptions.value) + ' ETH')}`);
      }

      const tx = await contract[contractConfig.mint.method](...params, txOptions);
      console.log(`${info('交易提交:')} ${highlight(tx.hash)}`);

      console.log(dim('等待确认...'));
      const receipt = await tx.wait();

      const duration = Date.now() - startTime;
      console.log(`${success('成功!')} ${dim('区块:')} ${highlight(receipt.blockNumber)} ${dim('Gas:')} ${highlight(receipt.gasUsed)} ${dim('时间:')} ${highlight(duration + 'ms')}`);

      return {
        success: true,
        txHash: receipt.transactionHash,
        blockNumber: receipt.blockNumber,
        gasUsed: Number(receipt.gasUsed),
        duration,
        attempts: attempt
      };

    } catch (error) {
      log(`第 ${attempt} 次失败: ${error.message}`, 'error');

      if (attempt >= config.retryAttempts) {
        return {
          success: false,
          error: error.message,
          duration: Date.now() - startTime,
          attempts: attempt
        };
      }

      const retryDelay = getRandomRetryDelay(config);
      console.log(warning(`${(retryDelay/1000).toFixed(1)}秒后重试...`));
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
}

// 执行批量mint
async function executeBatchMint(contractConfig, wallets, config) {
  console.log('\n' + highlight('开始批量mint:'));
  console.log(`${dim('-')} ${info('合约:')} ${highlight(contractConfig.name)}`);
  console.log(`${dim('-')} ${info('钱包数:')} ${highlight(wallets.length)}`);
  console.log(`${dim('-')} ${info('每钱包mint次数:')} ${highlight(config.batchMintCount)}`);
  console.log(`${dim('-')} ${info('间隔:')} ${highlight(config.mintIntervalMin + '-' + config.mintIntervalMax + '秒')}`);
  console.log(`${dim('-')} ${info('执行顺序:')} ${dim(wallets.map(w => `#${w.originalIndex}(...${w.addressSuffix})`).join(' → '))}`);
  
  const results = [];
  let totalOperations = wallets.length * config.batchMintCount;
  let currentOperation = 0;

  for (const wallet of wallets) {
    for (let mintIndex = 0; mintIndex < config.batchMintCount; mintIndex++) {
      currentOperation++;
      
      console.log(`\n${highlight(`[${currentOperation}/${totalOperations}]`)} ${info('钱包')} ${highlight('#' + wallet.originalIndex + '(...' + wallet.addressSuffix + ')')} ${dim('第')} ${highlight(mintIndex + 1)} ${dim('次mint')}`);
      console.log(`${dim('地址:')} ${info(wallet.address)}`);
      
      const result = await executeSingleMint(contractConfig, wallet, config);
      results.push({
        walletOriginalIndex: wallet.originalIndex,
        walletAddress: wallet.address,
        mintIndex: mintIndex + 1,
        ...result
      });

      if (currentOperation < totalOperations) {
        const interval = getRandomInterval(config.mintIntervalMin, config.mintIntervalMax);
        console.log(dim(`等待 ${interval/1000} 秒...`));
        await new Promise(resolve => setTimeout(resolve, interval));
      }
    }
  }

  // 显示结果
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log('\n' + colorize('='.repeat(50), 'cyan'));
  console.log(highlight('📊 批量mint完成:'));
  console.log(`   ${dim('-')} ${info('总操作:')} ${highlight(results.length)}`);
  console.log(`   ${dim('-')} ${success('成功:')} ${highlight(successful)}`);
  console.log(`   ${dim('-')} ${error('失败:')} ${highlight(failed)}`);
  console.log(`   ${dim('-')} ${info('成功率:')} ${highlight(((successful / results.length) * 100).toFixed(2) + '%')}`);
  
  if (successful > 0) {
    const totalGas = results.filter(r => r.success).reduce((sum, r) => sum + r.gasUsed, 0);
    console.log(`   ${dim('-')} ${info('总Gas:')} ${highlight(totalGas.toLocaleString())}`);
    console.log(`   ${dim('-')} ${info('平均Gas:')} ${highlight(Math.floor(totalGas / successful).toLocaleString())}`);
  }
  
  console.log(colorize('='.repeat(50), 'cyan'));

  return results;
}

// 显示帮助信息
function showHelp() {
  console.log('\n' + highlight('🎯 简化Auto Mint Tool'));
  console.log('');
  console.log(colorize('命令行模式:', 'cyan'));
  console.log(`  ${highlight('npm run start')}              ${dim('# 启动交互式界面')}`);
  console.log(`  ${highlight('npm run start mint')}         ${dim('# 直接执行mint')}`);
  console.log(`  ${highlight('npm run start wallets')}      ${dim('# 查看钱包')}`);
  console.log(`  ${highlight('npm run start contracts')}    ${dim('# 查看合约')}`);
  console.log(`  ${highlight('npm run start help')}         ${dim('# 显示帮助')}`);
  console.log('');
  console.log(colorize('配置 (.env):', 'cyan'));
  console.log(`  ${highlight('BATCH_MINT_COUNT=1')}          ${dim('# 每钱包mint次数')}`);
  console.log(`  ${highlight('MINT_INTERVAL_MIN=1')}         ${dim('# mint间隔最小值(秒)')}`);
  console.log(`  ${highlight('MINT_INTERVAL_MAX=30')}        ${dim('# mint间隔最大值(秒)')}`);
  console.log(`  ${highlight('RETRY_ATTEMPTS=3')}            ${dim('# 重试次数')}`);
  console.log(`  ${highlight('RETRY_DELAY_MIN=1000')}        ${dim('# 重试延迟最小值(毫秒)')}`);
  console.log(`  ${highlight('RETRY_DELAY_MAX=10000')}       ${dim('# 重试延迟最大值(毫秒)')}`);
  console.log('');
  console.log(colorize('钱包配置:', 'cyan'));
  console.log(`  ${highlight('configs/wallets.txt')}         ${dim('# 每行一个私钥')}`);
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  try {
    const config = loadConfig();
    
    if (command === 'help') {
      showHelp();
      return;
    }

    console.log(colorize('='.repeat(50), 'cyan'));
    console.log(highlight('简化Auto Mint Tool 启动'));
    console.log(colorize('='.repeat(50), 'cyan'));

    // 如果没有命令参数，直接启动交互式模式
    if (!command) {
      try {
        // 初始化
        console.log(info('创建网络连接...'));
        const provider = await createProvider(config);
        
        console.log(info('加载钱包...'));
        const indexedKeys = await loadWallets(config);
        const wallets = await initializeWallets(indexedKeys, provider);
        
        console.log(info('加载合约配置...'));
        const contracts = loadContracts();
        
        await interactiveMode(config, wallets, contracts);
      } catch (error) {
        log(`初始化失败: ${error.message}`, 'error');
        console.log(warning('🔄 仍可查看帮助信息...'));
        
        // 即使初始化失败，也可以进入简化的交互模式
        const rl = createInterface();
        while (true) {
          console.log('\n' + colorize('='.repeat(50), 'cyan'));
          console.log(highlight('🎯 简化Auto Mint Tool - 离线模式'));
          console.log(colorize('='.repeat(50), 'cyan'));
          console.log(colorize('1.', 'yellow') + ' 显示帮助');
          console.log(colorize('2.', 'yellow') + ' 退出');
          console.log(colorize('='.repeat(50), 'cyan'));
          
          const choice = await new Promise(resolve => {
            rl.question('请输入选择 (1-2): ', resolve);
          });
          
          if (choice === '1') {
            showHelp();
          } else if (choice === '2') {
            console.log(success('👋 再见!'));
            process.exit(0);
          } else {
            log('无效选择，请输入 1 或 2', 'error');
          }
          
          await new Promise(resolve => {
            rl.question('\n按回车键继续...', resolve);
          });
        }
      }
      return;
    }

    // 命令行模式需要完整初始化
    console.log(info('创建网络连接...'));
    const provider = await createProvider(config);
    
    console.log(info('加载钱包...'));
    const indexedKeys = await loadWallets(config);
    const wallets = await initializeWallets(indexedKeys, provider);
    
    if (wallets.length === 0) {
      throw new Error('没有可用的钱包');
    }

    console.log(info('加载合约配置...'));
    const contracts = loadContracts();

    // 命令行模式
    if (command === 'wallets') {
      console.log('\n' + highlight('💼 钱包列表:'));
      wallets.forEach((wallet, index) => {
        console.log(`   ${colorize((index + 1) + '.', 'yellow')} ${highlight('#' + wallet.originalIndex)} ${info(wallet.address)} ${dim('(' + wallet.balance + ' ETH)')}`);
      });
      return;
    }
    
    if (command === 'contracts') {
      console.log('\n' + highlight('📋 合约列表:'));
      contracts.forEach(contract => {
        console.log(`   ${success('✅')} ${highlight(contract.name)}: ${info(contract.address)} ${dim('(' + contract.type + ')')}`);
      });
      return;
    }

    if (command === 'mint') {
      if (contracts.length === 0) {
        throw new Error('没有可用的合约配置');
      }

      const contractConfig = contracts[0];
      console.log(`${info('使用合约:')} ${highlight(contractConfig.name)}`);
      
      const results = await executeBatchMint(contractConfig, wallets, config);
      
      if (results.some(r => r.success)) {
        log('Mint操作完成!', 'success');
      } else {
        log('所有mint操作都失败了!', 'error');
        process.exit(1);
      }
      return;
    }

    log('未知命令，使用 help 查看帮助', 'warning');

  } catch (error) {
    log(`执行失败: ${error.message}`, 'error');
    process.exit(1);
  }
}

// 运行
if (require.main === module) {
  main();
}

module.exports = { main };
