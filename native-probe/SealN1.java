// 仅在隔离验证环境使用。只接收一次性取包公钥，绝不传入发布私钥或口令。
import java.nio.file.*;
import java.security.*;
import java.security.spec.*;
import java.security.interfaces.RSAPublicKey;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import java.io.*;

class SealN1 {
  public static void main(String[] args) throws Exception {
    if(args.length!=1 && !(args.length==2 && args[1].equals("--check"))) throw new IllegalArgumentException("需要临时取包公钥");
    var b64=Base64.getEncoder();
    var pub=(RSAPublicKey)KeyFactory.getInstance("RSA").generatePublic(
        new X509EncodedKeySpec(Base64.getDecoder().decode(args[0])));
    if(pub.getModulus().bitLength()!=3072 || !pub.getPublicExponent().equals(RSAKeyGenParameterSpec.F4))
      throw new GeneralSecurityException("临时公钥不符合要求");
    // 只检查公钥时不读取文件。
    if(args.length==2)return;
    // 固定读取 N1 构建目录，禁止从外部参数选择任意文件。
    Path file=Path.of("n1-unsigned-output","Manyi-N1-unsigned.app");
    if(Files.isSymbolicLink(file.getParent()) || !Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS)
       || Files.size(file)>262144) throw new IOException("样例不存在或超出限制");
    byte[] data=Files.readAllBytes(file);
    if(data.length<4 || data.length>262144 || data[0]!=80 || data[1]!=75) throw new IOException("格式错误");
    // Java 标准库与浏览器 Web Crypto 使用相同的 OAEP 参数，每次生成新的内容密钥。
    var gen=KeyGenerator.getInstance("AES");gen.init(256);
    var key=gen.generateKey();
    Cipher wrap=Cipher.getInstance("RSA/ECB/OAEPPadding");
    wrap.init(Cipher.WRAP_MODE,pub,new OAEPParameterSpec("SHA-256","MGF1",MGF1ParameterSpec.SHA256,PSource.PSpecified.DEFAULT));
    byte[] wrapped=wrap.wrap(key);
    Cipher seal=Cipher.getInstance("AES/GCM/NoPadding");
    byte[] iv=new byte[12];new SecureRandom().nextBytes(iv);
    seal.init(Cipher.ENCRYPT_MODE,key,new GCMParameterSpec(128,iv));
    seal.updateAAD("Manyi-N1-R3".getBytes(java.nio.charset.StandardCharsets.US_ASCII));
    var buffer=new ByteArrayOutputStream();
    buffer.write(wrapped);buffer.write(iv);buffer.write(seal.doFinal(data));
    // 只输出密文，编号用于检测缺行。不能证明发件人身份，须另核对构建摘要。
    byte[] payload=buffer.toByteArray();
    System.out.println("MYN3:BEGIN");
    for(int i=0;i<payload.length;i+=144)
      System.out.printf(Locale.ROOT,"MYN3:%04d:%s%n",i/144,b64.encodeToString(Arrays.copyOfRange(payload,i,Math.min(i+144,payload.length))));
    System.out.println("MYN3:END");
  }
}
