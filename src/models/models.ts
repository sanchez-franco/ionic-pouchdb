export interface ApiResponse {
	info: ApiInfo;
	results: Character[];
}

export interface ApiInfo {
	count: number;
	pages: number;
	next: string | null;
	prev: string | null;
}

export interface Character {
	id: number;
	name: string;
	status: string;
	species: string;
	type: string;
	gender: string;
	origin: {
		name: string;
		url: string;
	};
	location: {
		name: string;
		url: string;
	};
	image: string;
	episode: string[];
}

export interface Filters {
	name?: string;
	status?: string;
	species?: string;
	type?: string;
	gender?: string;
}
