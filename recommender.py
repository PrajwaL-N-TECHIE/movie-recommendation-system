import os
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import linear_kernel

# Configuration
DATASET_NAME = 'tmdb/tmdb-movie-metadata'
CSV_FILE = 'tmdb_5000_movies.csv'

def fetch_data():
    if not os.path.exists(CSV_FILE):
        print(f"Dataset not found. Searching for kaggle.json in {os.getcwd()}...")
        os.environ['KAGGLE_CONFIG_DIR'] = os.getcwd()
        try:
            from kaggle.api.kaggle_api_extended import KaggleApi
            api = KaggleApi()
            api.authenticate()
            api.dataset_download_files(DATASET_NAME, path='.', unzip=True)
        except Exception as e:
            print("Error: Could not download data. Ensure kaggle.json is present.")
            raise e

def get_model_and_data():
    fetch_data()
    df = pd.read_csv(CSV_FILE)
    df['overview'] = df['overview'].fillna('')

    tfidf = TfidfVectorizer(stop_words='english')
    tfidf_matrix = tfidf.fit_transform(df['overview'])
    
    cosine_sim = linear_kernel(tfidf_matrix, tfidf_matrix)

    # 🟢 FIX: Create a mapping where keys are LOWERCASE for easy searching
    # We store the index, but look it up using lowercase titles
    indices = pd.Series(df.index, index=df['original_title'].str.lower()).drop_duplicates()

    return df, cosine_sim, indices

print("Initializing Recommender Engine...")
df, cosine_sim, indices = get_model_and_data()
print("Engine Ready.")

def get_recommendations(user_input):
    try:
        # 🟢 FIX: Convert user input to lowercase immediately
        search_term = user_input.lower().strip()

        # 1. Try to find an exact match (e.g., "avatar" -> matches "avatar" key)
        if search_term in indices:
            idx = indices[search_term]
        else:
            # 2. If no exact match, try to find a partial match
            # e.g., user typed "dark knight", we find "the dark knight"
            matches = df[df['original_title'].str.lower().str.contains(search_term)]
            
            if matches.empty:
                return []
            
            # Take the first match found
            idx = matches.index[0]

        # Handle duplicates if any
        if isinstance(idx, pd.Series):
            idx = idx.iloc[0]

        sim_scores = list(enumerate(cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        sim_scores = sim_scores[1:6]
        movie_indices = [i[0] for i in sim_scores]

        return df['original_title'].iloc[movie_indices].tolist()
        
    except Exception as e:
        print(f"Error: {e}")
        return []