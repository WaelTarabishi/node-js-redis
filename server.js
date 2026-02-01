import express from "express";
import axios from "axios";
import cors from "cors";
import { createClient } from "redis";

const app = express();
const PORT = 3000;
const DEFAULT_EXPIRATION = 3600;

const redisClient = createClient();

redisClient.on("error", (err) => {
  console.error("Redis Client Error:", err);
});

await redisClient.connect();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.get("/photos", async (req, res) => {
  const albumId = req.query.albumId || "";
  const cacheKey = `photos:${albumId || "all"}`;

  try {
    const cached = await redisClient.get(cacheKey);

    if (cached) {
      console.log("Photos retrieved from Redis");
      return res.json(JSON.parse(cached));
    }

    const url = "https://jsonplaceholder.typicode.com/photos";
    const { data } = await axios.get(url, {
      params: albumId ? { albumId } : {},
    });

    console.log("Photos retrieved from API");

    await redisClient.setEx(cacheKey, DEFAULT_EXPIRATION, JSON.stringify(data));
    return res.json(data);
  } catch (err) {
    console.error("Route error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
