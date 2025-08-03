// src/components/CharacterGrid.tsx
import { IonCard, IonCardHeader, IonCardSubtitle, IonCardTitle, IonCol, IonGrid, IonImg, IonRow } from '@ionic/react';
import React from 'react';
import { Character } from '../models/models';
import './CharacterGrid.css';

interface CharacterGridProps {
	characters: Character[];
}

const CharacterGrid: React.FC<CharacterGridProps> = ({ characters }) => {
	return (
		<IonGrid>
			<IonRow>
				{characters.map(character => (
					<IonCol size='12' size-md='6' size-lg='4' key={character.id}>
						<IonCard className='character-card'>
							<IonImg src={character.image} alt={character.name} />
							<IonCardHeader>
								<IonCardSubtitle>
									{character.species} - {character.status}
								</IonCardSubtitle>
								<IonCardTitle>{character.name}</IonCardTitle>
							</IonCardHeader>
						</IonCard>
					</IonCol>
				))}
			</IonRow>
		</IonGrid>
	);
};

export default CharacterGrid;
