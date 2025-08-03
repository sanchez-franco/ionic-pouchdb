// src/pages/Home.tsx
import {
	IonAlert,
	IonButton,
	IonButtons,
	IonCol,
	IonContent,
	IonFooter,
	IonGrid,
	IonHeader,
	IonIcon,
	IonLabel,
	IonLoading,
	IonPage,
	IonProgressBar,
	IonRow,
	IonTitle,
	IonToolbar,
	useIonToast,
} from '@ionic/react';
import { downloadOutline, refreshOutline, reloadOutline, trashOutline } from 'ionicons/icons';
import React, { useCallback, useEffect, useState } from 'react';
import CharacterGrid from '../components/CharacterGrid';
import { fetchCharacters } from '../services/api';
import { clearLocalDb, getDb, getPaginatedCharactersFromLocalDb, saveCharacters } from '../services/database';
import { ITEMS_PER_PAGE } from '../utils/constants';
import { useNetworkStatus } from '../utils/network';

import { Character } from '../models/models';
import './Home.css';

const Home: React.FC = () => {
	const [characters, setCharacters] = useState<Character[]>([]);
	const [loading, setLoading] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [totalCharactersCount, setTotalCharactersCount] = useState(0);
	const isOnline = useNetworkStatus();
	const [presentToast] = useIonToast();
	const [showAlert, setShowAlert] = useState(false);
	const [alertMessage, setAlertMessage] = useState('');
	const [fetchProgress, setFetchProgress] = useState(0);

	const showToast = useCallback(
		(message: string, color: string = 'primary') => {
			presentToast({
				message: message,
				duration: 2000,
				position: 'bottom',
				color: color,
			});
		},
		[presentToast]
	);

	const loadCharacters = useCallback(
		async (page: number, forceRefreshOnline: boolean = false) => {
			setLoading(true);
			let charactersToSet: Character[] = [];
			let totalCountToSet = 0;
			let totalPagesToSet = 1;

			try {
				if (isOnline && forceRefreshOnline) {
					console.log(`Force fetching page ${page} from API (online)...`);
					const apiData = await fetchCharacters(page);
					charactersToSet = apiData.results;
					totalCountToSet = apiData.info.count;
					totalPagesToSet = apiData.info.pages;
					await saveCharacters(apiData.results); // This handles both insert and update
					showToast('Data fetched from API and cached.', 'success');
				} else if (isOnline) {
					console.log(`Attempting to fetch page ${page} from API...`);
					try {
						const apiData = await fetchCharacters(page);
						charactersToSet = apiData.results;
						totalCountToSet = apiData.info.count;
						totalPagesToSet = apiData.info.pages;
						await saveCharacters(apiData.results); // This handles both insert and update
						showToast('Data fetched from API and cached.', 'success');
					} catch (apiError) {
						console.warn('API call failed, falling back to local DB:', apiError);
						showToast('API unreachable. Loading data from local cache.', 'warning');
						const { characters: localData, totalCount } = await getPaginatedCharactersFromLocalDb(page, ITEMS_PER_PAGE);
						charactersToSet = localData as Character[];
						totalCountToSet = totalCount;
						totalPagesToSet = Math.ceil(totalCount / ITEMS_PER_PAGE);
						if (localData.length === 0) {
							showToast('No cached data found. Connect to internet to fetch.', 'danger');
						}
					}
				} else {
					console.log(`Fetching page ${page} from local DB (offline)...`);
					const { characters: localData, totalCount } = await getPaginatedCharactersFromLocalDb(page, ITEMS_PER_PAGE);
					charactersToSet = localData as Character[];
					totalCountToSet = totalCount;
					totalPagesToSet = Math.ceil(totalCount / ITEMS_PER_PAGE);
					if (localData.length === 0) {
						showToast('No cached data found. Connect to internet to fetch.', 'danger');
					} else {
						showToast('No internet. Loading data from local cache.', 'warning');
					}
				}
			} catch (error) {
				console.error('Failed to load characters from any source:', error);
				showToast('Error loading characters. No data available.', 'danger');
				charactersToSet = [];
				totalCountToSet = 0;
				totalPagesToSet = 1;
			} finally {
				setCharacters(charactersToSet);
				setTotalCharactersCount(totalCountToSet);
				setTotalPages(totalPagesToSet);
				setLoading(false);
			}
		},
		[isOnline, showToast]
	);

	useEffect(() => {
		getDb();
		loadCharacters(currentPage);
	}, [currentPage, loadCharacters]);

	const handleNextPage = () => {
		if (currentPage < totalPages) {
			setCurrentPage(prev => prev + 1);
		}
	};

	const handlePrevPage = () => {
		if (currentPage > 1) {
			setCurrentPage(prev => prev - 1);
		}
	};

	const loadAllDataFromApi = async () => {
		if (!isOnline) {
			setAlertMessage('You need to be online to fetch all data from the API.');
			setShowAlert(true);
			return;
		}

		setLoading(true);
		setFetchProgress(0);
		let allCharacters: Character[] = [];
		let page = 1;
		let hasMore = true;
		let totalApiPages = 1;

		debugger;
		showToast('Fetching all data from API, please wait...', 'secondary');

		try {
			while (hasMore) {
				const apiData = await fetchCharacters(page);
				allCharacters = [...allCharacters, ...apiData.results]; // Collect all for display

				// Store characters in PouchDB. saveCharacters uses bulkDocs,
				// which efficiently inserts new and updates existing documents.
				await saveCharacters(apiData.results);

				totalApiPages = apiData.info.pages;
				setFetchProgress(page / totalApiPages);

				if (apiData.info.next) {
					page++;
				} else {
					hasMore = false;
				}
				await new Promise(resolve => setTimeout(resolve, 50));
			}
			// After fetching all pages, refresh the view from the local database
			// to reflect all newly added/updated characters.
			setCurrentPage(1);
			await loadCharacters(1, true); // Force a refresh from DB (which now has all data)
			showToast(`Successfully fetched and stored ${allCharacters.length} characters locally!`, 'success');
		} catch (error) {
			console.error('Error fetching all data:', error);
			showToast('Error fetching all data from API. Some data might be incomplete.', 'danger');
		} finally {
			setLoading(false);
			setFetchProgress(0);
		}
	};

	const handleClearLocalDb = async () => {
		setLoading(true);
		try {
			await clearLocalDb();
			setCharacters([]);
			setCurrentPage(1);
			setTotalPages(1);
			setTotalCharactersCount(0);
			showToast('Local database cleared.', 'success');
			await loadCharacters(1, true);
		} catch (error) {
			console.error('Error clearing local DB:', error);
			showToast('Error clearing local database.', 'danger');
		} finally {
			setLoading(false);
		}
	};

	return (
		<IonPage>
			<IonHeader>
				<IonToolbar>
					<IonTitle>Rick & Morty Characters</IonTitle>
					<IonButtons slot='end'>
						<IonButton onClick={() => loadCharacters(currentPage, true)} color={isOnline ? 'success' : 'warning'}>
							<IonIcon icon={isOnline ? refreshOutline : reloadOutline} />
							<IonLabel>{isOnline ? 'Online' : 'Offline'}</IonLabel>
						</IonButton>
					</IonButtons>
				</IonToolbar>
			</IonHeader>
			<IonContent fullscreen>
				<IonHeader collapse='condense'>
					<IonToolbar>
						<IonTitle size='large'>Rick & Morty Characters</IonTitle>
					</IonToolbar>
				</IonHeader>

				<IonLoading isOpen={loading && fetchProgress === 0} message='Loading characters...' />
				{fetchProgress > 0 && (
					<div className='progress-container'>
						<IonProgressBar value={fetchProgress} color='secondary'></IonProgressBar>
						<IonLabel className='progress-label'>Fetching all data: {Math.round(fetchProgress * 100)}%</IonLabel>
					</div>
				)}

				<div className='button-actions'>
					<IonButton expand='block' onClick={loadAllDataFromApi} disabled={loading || !isOnline} className='action-button'>
						<IonIcon slot='start' icon={downloadOutline} />
						Fetch ALL Data (Online Only)
					</IonButton>
					<IonButton expand='block' onClick={handleClearLocalDb} color='danger' disabled={loading} className='action-button'>
						<IonIcon slot='start' icon={trashOutline} />
						Clear Local Cache
					</IonButton>
				</div>

				{characters.length === 0 && !loading && fetchProgress === 0 && (
					<IonGrid className='ion-text-center ion-padding'>
						<IonRow>
							<IonCol>
								<IonLabel>No characters found. Fetch data or go online.</IonLabel>
							</IonCol>
						</IonRow>
					</IonGrid>
				)}

				<CharacterGrid characters={characters} />

				<IonFooter>
					<IonToolbar>
						<IonButtons slot='start'>
							<IonButton onClick={handlePrevPage} disabled={currentPage === 1 || loading}>
								Previous
							</IonButton>
						</IonButtons>
						<IonTitle className='ion-text-center'>
							Page {currentPage} of {totalPages} ({totalCharactersCount} total)
						</IonTitle>
						<IonButtons slot='end'>
							<IonButton onClick={handleNextPage} disabled={currentPage === totalPages || loading}>
								Next
							</IonButton>
						</IonButtons>
					</IonToolbar>
				</IonFooter>

				<IonAlert isOpen={showAlert} onDidDismiss={() => setShowAlert(false)} header={'Action Unavailable'} message={alertMessage} buttons={['OK']} />
			</IonContent>
		</IonPage>
	);
};

export default Home;
