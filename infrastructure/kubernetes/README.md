# CloudOps AI on Kubernetes (Minikube)

Local-only, zero-cost manifests. No cloud cluster or paid service required.

## Steps

```bash
minikube start

# Build images into Minikube's Docker daemon so no registry is needed:
eval $(minikube docker-env)
docker build -t cloudops-ai-backend:latest .
docker build -f infrastructure/docker/frontend.Dockerfile \
  --build-arg VITE_API_URL=http://localhost:8000 \
  -t cloudops-ai-frontend:latest .

kubectl apply -k infrastructure/kubernetes/
kubectl -n cloudops-ai get pods,svc

# Access (two terminals, or use the ingress example):
kubectl -n cloudops-ai port-forward svc/frontend 8080:80
kubectl -n cloudops-ai port-forward svc/backend 8000:8000
```

Then open http://localhost:8080 (UI) and http://localhost:8000/docs (Swagger).

## Notes

- `secret.example.yaml` is a placeholder; copy/rename only if you need real
  secrets, and never commit filled-in values.
- `ingress.example.yaml` needs an ingress controller:
  `minikube addons enable ingress`, plus a `cloudops.local` hosts entry.
- SQLite data lives on an `emptyDir` and is lost when the backend pod is
  replaced. Use PostgreSQL + a PersistentVolumeClaim for real persistence.
- Cleanup: `kubectl delete -k infrastructure/kubernetes/`
