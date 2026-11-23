import joblib

# Load the saved model and TF-IDF vectorizer
model = joblib.load("category_model.pkl")
tfidf = joblib.load("tfidf_vectorizer.pkl")

print("Model loaded successfully!")

while True:
    complaint = input("\nEnter a complaint (or type 'exit'): ")

    if complaint.lower() == "exit":
        break

    # Convert complaint text into TF-IDF features
    complaint_tfidf = tfidf.transform([complaint])

    # Predict category
    prediction = model.predict(complaint_tfidf)

    # Get confidence
    probabilities = model.predict_proba(complaint_tfidf)
    confidence = probabilities.max() * 100

    print("Predicted category:", prediction[0])
    print("Confidence:", round(confidence, 2), "%")