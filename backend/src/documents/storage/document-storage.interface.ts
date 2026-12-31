export interface StoredDocumentResult {
    storageProvider: string;
    storageKey: string;
    mimeType: string;
    fileSize: number;
}

export interface DocumentStorageProvider {
    savePrivateDocument(
        file: Express.Multer.File,
    ): Promise<StoredDocumentResult>;
    readPrivateDocument(
        storageProvider: string,
        storageKey: string,
    ): Promise<Buffer>;
    getSignedAccessUrl(
        storageProvider: string,
        storageKey: string,
        ttlSeconds?: number,
    ): string | null;
}
