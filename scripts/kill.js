
const {execSync}=require('child_process');
try{ execSync('taskkill /F /IM 法考全真机考模拟器.exe',{stdio:'ignore'}); console.log('killed'); }catch(e){ console.log('none running'); }
try{ execSync('taskkill /F /IM electron.exe',{stdio:'ignore'}); }catch(e){}
