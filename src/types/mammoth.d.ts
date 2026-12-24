declare module "mammoth" { export interface Result { value: string; messages: any[]; }; export function extractRawText(options: { buffer: Buffer }): Promise<Result>; }
