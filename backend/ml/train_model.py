import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

data = pd.read_csv("complaints_dataset_v2.csv")

X = data["complaint_text"]
y = data["category"]

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

print("Total data:", len(data))
print("Training data:", len(X_train))
print("Testing data:", len(X_test))

tfidf = TfidfVectorizer()

X_train_tfidf = tfidf.fit_transform(X_train)
X_test_tfidf = tfidf.transform(X_test)

print("TF-IDF training shape:", X_train_tfidf.shape)

model = LogisticRegression()

model.fit(X_train_tfidf, y_train)
joblib.dump(model, "category_model.pkl")
joblib.dump(tfidf, "tfidf_vectorizer.pkl")

print("Model and TF-IDF vectorizer saved!")
print("Model training complete!")

y_pred = model.predict(X_test_tfidf)

accuracy = accuracy_score(y_test, y_pred)

print("Accuracy:", accuracy)
print("Accuracy percentage:", accuracy * 100)

while True:
    complaint = input("\nEnter a complaint (or type 'exit'): ")

    if complaint.lower() == "exit":
        break

    complaint_tfidf = tfidf.transform([complaint])

    prediction = model.predict(complaint_tfidf)

    probabilities = model.predict_proba(complaint_tfidf)

    confidence = probabilities.max() * 100

    print("Predicted category:", prediction[0])
    print("Confidence:", round(confidence, 2), "%")

    category_probabilities = list(
        zip(model.classes_, probabilities[0])
    )

    category_probabilities.sort(
        key=lambda x: x[1],
        reverse=True
    )

    print("\nTop 3 predictions:")

    for category, probability in category_probabilities[:3]:
        print(category, ":", round(probability * 100, 2), "%")