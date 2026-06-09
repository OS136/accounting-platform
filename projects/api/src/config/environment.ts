import path from "path";
interface EnvironmentConfig {
  NODE_ENV: string;
  PORT: number;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  DATABASE_PATH: string;
}

function validateEnvironment(): EnvironmentConfig {
  const requiredEnvVars = ["JWT_SECRET"];

  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      throw new Error(`Missing required environment variable: ${envVar}`);
    }
  }

  // get absolute path for database
  const databasePath = process.env.DATABASE_PATH
    ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
    : path.join(__dirname, "../../database/countis.db");

  return {
    NODE_ENV: process.env.NODE_ENV || "development",
    PORT: parseInt(process.env.PORT || "3000", 10),
    JWT_SECRET: process.env.JWT_SECRET!,
    JWT_EXPIRATION: process.env.JWT_EXPIRATION || "7d",
    DATABASE_PATH: databasePath,
  };
}

export const env = validateEnvironment();
export default env;
