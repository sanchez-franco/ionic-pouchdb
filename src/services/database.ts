import PouchDB from 'pouchdb';
import PouchDBFind from 'pouchdb-find';
import { Character } from '../models/models';

type CharacterKeys = (keyof Character)[];
const characterFields: CharacterKeys = ['id', 'name', 'status', 'species', 'type', 'gender', 'origin', 'location', 'image', 'episode'];

// Extend PouchDB with the find plugin
PouchDB.plugin(PouchDBFind);

let db: PouchDB.Database;

const init = async () => {
	db = new PouchDB<Character>('rick_and_morty_characters_db');
	await db.createIndex({ index: { fields: ['id'] } });
};

export const getDb = async () => {
	if (!db) {
		await init();
	}
	return db;
};

export const saveCharacters = async (characters: Character[]) => {
	const docs = characters.map(char => ({
		_id: char.id.toString(), // PouchDB requires _id for unique documents
		...char,
	}));
	try {
		// bulkDocs efficiently handles both inserting new documents and updating existing ones.
		// If a document with _id already exists, it will be updated.
		const db = await getDb();
		await db.bulkDocs(docs);
	} catch (error) {
		console.error('Error saving characters to local DB:', error);
		throw error;
	}
};

export const getPaginatedCharactersFromLocalDb = async (page: number, limit: number) => {
	try {
		const db = await getDb();

		const offset = (page - 1) * limit;
		const result = await db.find({
			selector: { id: { $gt: 0 } },
			sort: ['id'],
			skip: offset,
			limit: limit,
			fields: characterFields,
		});

		const characters = result.docs as unknown as Character[];

		const totalCountResult = await db.allDocs();
		const totalCount = totalCountResult.total_rows;

		return { characters, totalCount };
	} catch (error) {
		console.error('Error fetching paginated characters from local DB:', error);
		return { characters: [], totalCount: 0 };
	}
};

export const clearLocalDb = async () => {
	const db = await getDb();
	await db.destroy();
	await init();
};
