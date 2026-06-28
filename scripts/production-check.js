const required = [
  "DATABASE_URL",
  "DIRECT_URL",
  "SESSION_SECRET",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD",
  "NEXT_PUBLIC_APP_URL",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "PAYMENT_INSTRUCTIONS_AR",
];

function validate(env) {
  const errors = [];
  if (env.NODE_ENV !== "production") errors.push("NODE_ENV must be production");
  for (const name of required) if (!env[name]?.trim()) errors.push(`${name} is required`);
  if (!/^\d+$/.test(env.PORT || "") || +env.PORT < 1 || +env.PORT > 65535)
    errors.push("PORT must be a valid port");
  if ((env.SESSION_SECRET || "").length < 32) errors.push("SESSION_SECRET must be at least 32 characters");
  if ((env.ADMIN_PASSWORD || "").length < 12) errors.push("ADMIN_PASSWORD must be at least 12 characters");
  for (const name of required) {
    if (/replace|change-me|example|password/i.test(env[name] || ""))
      errors.push(`${name} still contains a placeholder`);
  }
  for (const name of ["DATABASE_URL", "DIRECT_URL"]) {
    try {
      if (!["postgres:", "postgresql:"].includes(new URL(env[name]).protocol))
        errors.push(`${name} must be a PostgreSQL URL`);
    } catch {
      errors.push(`${name} must be a valid URL`);
    }
  }
  try {
    const appUrl = new URL(env.NEXT_PUBLIC_APP_URL);
    if (appUrl.protocol !== "https:" || ["localhost", "127.0.0.1"].includes(appUrl.hostname))
      errors.push("NEXT_PUBLIC_APP_URL must be the public HTTPS URL");
  } catch {
    errors.push("NEXT_PUBLIC_APP_URL must be a valid URL");
  }
  return [...new Set(errors)];
}

if (require.main === module) {
  const errors = validate(process.env);
  if (errors.length) {
    console.error(`Production configuration invalid:\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }
  console.log("Production configuration is valid.");
}

module.exports = { validate };
