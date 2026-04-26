import { SQLDatabase } from "encore.dev/storage/sqldb";

export const ragDB = new SQLDatabase("rag", {
  migrations: "./migrations",
});
