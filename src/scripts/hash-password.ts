import bcrypt from "bcryptjs";

async function main() {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error(
      'Usage: npm run hash-password -- "<your-password-min-8-chars>"'
    );
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 12);
  const envLocalEscaped = hash.replace(/\$/g, "\\$");

  console.log("For .env.local (escape $ so Next.js does not expand variables):");
  console.log(`ADMIN_PASSWORD_HASH=${envLocalEscaped}`);
  console.log("");
  console.log("For Vercel Environment Variables (paste raw hash):");
  console.log(`ADMIN_PASSWORD_HASH=${hash}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
