import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;
export const MAX_PASSWORD_BYTES = 72;

// Вычисляется один раз при старте процесса с тем же SALT_ROUNDS,
// чтобы скрыть время проверки при несуществующем email в login().
export const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
    "electro-shop-dummy-timing-shield",
    SALT_ROUNDS,
);

export function isPasswordWithinByteLimit(password: string): boolean {
    return Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES;
}

export async function hashPassword(password: string): Promise<string> {
    if (!isPasswordWithinByteLimit(password)) {
        throw new Error(
            `Password exceeds bcrypt ${MAX_PASSWORD_BYTES}-byte limit`,
        );
    }

    return await bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
    password: string,
    passwordHash: string,
): Promise<boolean> {
    if (!isPasswordWithinByteLimit(password)) {
        return false;
    }

    try {
        return await bcrypt.compare(password, passwordHash);
    } catch {
        return false;
    }
}
