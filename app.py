from flask import Flask, render_template, request, jsonify
from recommender import get_recommendations

app = Flask(__name__)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/recommend', methods=['POST'])
def recommend():
    data = request.get_json()
    movie_title = data.get('title', '').strip()
    
    if not movie_title:
        return jsonify({'error': 'No title provided'}), 400

    recommendations = get_recommendations(movie_title)
    
    if not recommendations:
        return jsonify({'status': 'not_found', 'message': 'Movie not found in database.'})
    
    return jsonify({'status': 'success', 'data': recommendations})

if __name__ == '__main__':
    app.run(debug=True)