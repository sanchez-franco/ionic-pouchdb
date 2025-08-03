// src/services/api.ts
import axios from 'axios';
import { ApiResponse } from '../models/models';

const API_BASE_URL = 'https://rickandmortyapi.com/api';

export const fetchCharacters = async (page: number = 1): Promise<ApiResponse> => {
	try {
		const response = await axios.get(`${API_BASE_URL}/character?page=${page}`);

		return response.data as ApiResponse;
	} catch (error) {
		console.error(`Error fetching page ${page} from API:`, error);
		throw error;
	}
};
