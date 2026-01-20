import { redis } from "@/lib/redis";
import { Elysia } from "elysia";
import { nanoid } from "nanoid";
import { authMiddleware } from "./auth";
import { z } from "zod";
import { Message, realtime } from "@/lib/realtime";
const ROOM_TTL_SECONDS = 60 * 10;

const rooms = new Elysia({ prefix: "/room" }).post("/", async () => {
    const roomId = nanoid();

    await redis.hset(`room:${roomId}`, {
        connected: [],
        createdAt: Date.now(),
    });

    await redis.expire(`room:${roomId}`, ROOM_TTL_SECONDS);

    return { roomId };
});

const messageSchema = z.object({
    sender: z.string().max(1000),
    text: z.string().max(1000),
});

const messageQuerySchema = z.object({
    roomId: z.string(),
});

const messages = new Elysia({ prefix: "/messages" })
    .use(authMiddleware)
    .post(
        "/",
        async ({ body, auth }) => {
            const { sender, text } = body;
            const { roomId } = auth;

            const roomExists = await redis.exists(`room:${roomId}`);

            if (!roomExists) {
                return { error: "Room not found" };
            }

            const message: Message = {
                id: nanoid(),
                sender,
                text,
                timestamp: Date.now(),
                roomId,
            };

            await redis.rpush(`messages:${roomId}`, {
                ...message,
                token: auth.token,
            });

            await realtime.channel(roomId).emit("chat.message", message);

            const remaining = await redis.ttl(`room:${roomId}`);

            await redis.expire(`messages:${roomId}`, remaining);
            await redis.expire(`history:${roomId}`, remaining);
            await redis.expire(roomId, remaining);
        },
        {
            query: messageQuerySchema,
            body: messageSchema,
        },
    )
    .get(
        "/",
        async ({ auth }) => {
            const { roomId, token } = auth;
            const messages = await redis.lrange<Message>(
                `messages:${roomId}`,
                0,
                -1,
            );
            return {
                messages: messages.map((m) => ({
                    ...m,
                    token: m.token === token ? m.token : undefined,
                })),
            };
        },
        {
            query: messageQuerySchema,
        },
    );

const app = new Elysia({ prefix: "/api" }).use(rooms).use(messages);

export type App = typeof app;

export const GET = app.fetch;
export const POST = app.fetch;
