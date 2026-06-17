import Dexie, { type EntityTable } from "dexie";

export interface Character {
  id: string;
  name: string;
  subtitle?: string;
  avatarImageId?: string;
  /** Hex like #c45c3e — bubble / card accent */
  accentHex: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ImageRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  characterId?: string;
  caption?: string;
  tags?: string;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  characterIds?: string; // comma-separated character IDs for quick filter
  createdAt: number;
  updatedAt: number;
}

export interface Message {
  id: string;
  conversationId: string;
  characterId: string;
  body: string;
  imageId?: string;
  sortOrder: number;
  createdAt: number;
}

class CustomChatDB extends Dexie {
  characters!: EntityTable<Character, "id">;
  images!: EntityTable<ImageRecord, "id">;
  conversations!: EntityTable<Conversation, "id">;
  messages!: EntityTable<Message, "id">;

  constructor() {
    super("customcaht");
    this.version(1).stores({
      characters: "id, name, createdAt, updatedAt",
      images: "id, characterId, createdAt",
      conversations: "id, createdAt, updatedAt",
      messages: "id, conversationId, characterId, sortOrder, createdAt",
    });
  }
}

export const db = new CustomChatDB();
