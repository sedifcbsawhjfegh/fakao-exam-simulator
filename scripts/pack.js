
const fs=require('fs'), path=require('path'), cp=require('child_process');
const root=path.resolve(__dirname,'..');
const appDir=path.join(root,'build','electron-app');
const release=path.join(root,'release','法考全真机考模拟器');
// 1) 复制单文件页面
fs.copyFileSync(path.join(release,'app','index.html'), path.join(appDir,'index.html'));
// 2) 打包
const outDir=path.join(release,'程序');
const args=['--platform=win32','--arch=x64','--out='+outDir,'--overwrite','--prune=true','--app-version=1.0.0','--win32-icon='+path.join(appDir,'build','icon.ico'),'.'];
console.log('packaging...');
process.env.ELECTRON_CACHE = path.join(root,'build','electron-cache');
process.env.ELECTRON_MIRROR = 'https://registry.npmmirror.com/-/binary/electron/';
const res=cp.spawnSync(process.platform==='win32'?'npx.cmd':'npx', ['electron-packager', appDir, '法考全真机考模拟器', ...args], {stdio:'inherit', cwd:appDir, shell:true});
// 说明：npx electron-packager <dir> [options]
if(res.status!==0){ console.error('packager failed', res.status); process.exit(res.status||1); }
// 3) 说明文件
const readme=[
 '法考全真机考模拟器 v1.3.3（Windows 桌面版）',
 '',
 '【如何运行】',
 '1) 双击「程序\\法考全真机考模拟器-win32-x64\\法考全真机考模拟器.exe」即可启动（绿色免安装，无需安装）。',
 '2) 程序启动后自动进入全屏考场模式，隐藏菜单栏，屏蔽右键菜单、缩放与开发者快捷键，全程断网可用、零外链。',
 '3) 考试进行中关闭窗口会弹出确认提示；交卷后可在「返回首页」界面点击「退出程序」正常退出。',
 '4) 成绩记录保存在本机用户数据目录（%APPDATA%\\法考全真机考模拟器\\成绩记录.json），按试卷一/试卷二/主观题分别记录得分、用时、未答题数，可在「成绩记录」页回看。',
 '',
 '【内置题库】',
 '题库\\questions.json：完整题库结构（试卷一、试卷二、主观题 + 法条库 + 三份说明文件）。',
 '题库\\questions-importable.json：可直接在程序内「导入自己的题库」中使用的扁平数组格式。',
 '共 205 道示例题：客观题 200 道（试卷一 100 题、试卷二 100 题，各为单选 50×1 分、多选 35×2 分、不定项 15×2 分，合计 150 分）；主观题 5 道（案例分析 3、法律文书 1、论述 1，满分按官方 180 分折算）。法条 72 条。',
 '科目分布：刑法 41、民法 40、刑诉法 30、民诉法 30、行政法 26、商经知 21、理论法 9、三国法 8。',
 '所有题目均为「示例题（非真题）」，法条摘录自国家法律法规数据库（flk.npc.gov.cn）等公开文本。',
 '',
 '【备用：网页版】',
 'app\\index.html 为同一套界面的单文件版本，可直接双击用浏览器打开（手机浏览器同样可用）。',
 '',
 '【免责说明】',
 '本程序为个人备考练习工具，与司法部官方机考系统无关，不构成法律意见。'
].join('\r\n');
if(!fs.existsSync(path.join(release,'使用说明.txt'))) fs.writeFileSync(path.join(release,'使用说明.txt'), readme, 'utf8'); /* 保留已有 使用说明.txt（v1.3.3 起由发布流程维护，不再用旧模板覆盖 */
console.log('done');
