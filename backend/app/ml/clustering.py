from typing import Any, Dict
from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN

def get_clustering_models() -> Dict[str, Dict[str, Any]]:
    return {
        "kmeans": {
            "name": "K-Means Clustering",
            "model_cls": KMeans,
            "default_params": {"n_clusters": 3, "random_state": 42}
        },
        "agglomerative": {
            "name": "Agglomerative Hierarchical Clustering",
            "model_cls": AgglomerativeClustering,
            "default_params": {"n_clusters": 3}
        },
        "dbscan": {
            "name": "DBSCAN (Density-Based)",
            "model_cls": DBSCAN,
            "default_params": {"eps": 0.5, "min_samples": 5}
        }
    }
