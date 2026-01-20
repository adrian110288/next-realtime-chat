import { nanoid } from "nanoid";
import { useEffect, useState } from "react";

const ANIMALS = ["wolf", "fox", "bear", "shark"];

const STORAGE_KEY = "chat-identity";

const generateIdentity = () => {
    const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    return `anonymous-${animal}-${nanoid(5)}`;
};

export const useUsername = () => {
 
    const [identity, setIdentity] = useState("");

    useEffect(() => {
        const main = () => {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                setIdentity(stored);
            } else {
                const newIdentity = generateIdentity();
                localStorage.setItem(STORAGE_KEY, newIdentity);
                setIdentity(newIdentity);
            }
        };
        main();
    }, []);
    
    return { identity };
}