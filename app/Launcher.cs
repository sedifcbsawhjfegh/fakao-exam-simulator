using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;

[assembly: AssemblyTitle("法考全真机考模拟器")]
[assembly: AssemblyProduct("法考全真机考模拟器")]
[assembly: AssemblyFileVersion("2.3.0")]
[assembly: AssemblyVersion("2.3.0.0")]

static class Program {
  [STAThread]
  static void Main(string[] args) {
    try {
      string baseDir = AppDomain.CurrentDomain.BaseDirectory;
      string target = Path.Combine(baseDir, @"程序\法考全真机考模拟器-win32-x64\法考全真机考模拟器.exe");
      if (!File.Exists(target)) {
        MessageBox.Show("未找到主程序：\n" + target + "\n\n请确认发布目录完整（「程序」文件夹不能删除或改名）。", "法考全真机考模拟器", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        return;
      }
      var sb = new StringBuilder();
      foreach (var a in args) {
        if (sb.Length > 0) sb.Append(' ');
        sb.Append('"').Append(a.Replace("\\", "\\\\").Replace("\"", "\\\"")).Append('"');
      }
      var psi = new ProcessStartInfo(target, sb.ToString());
      psi.WorkingDirectory = Path.GetDirectoryName(target);
      psi.UseShellExecute = false;
      Process.Start(psi);
    } catch (Exception ex) {
      MessageBox.Show("启动失败：" + ex.Message, "法考全真机考模拟器", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }
  }
}
