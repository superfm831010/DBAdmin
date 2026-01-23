export declare const logger: {
    debug(message: string, ...args: unknown[]): void;
    info(message: string, ...args: unknown[]): void;
    warn(message: string, ...args: unknown[]): void;
    error(message: string, ...args: unknown[]): void;
    sql(info: {
        original?: string;
        processed?: string;
        database?: string;
        error?: string;
    }): void;
};
export default logger;
//# sourceMappingURL=logger.d.ts.map