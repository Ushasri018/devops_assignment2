DevOps Tools Assignment Solution: Automated CI/CD Pipeline



This document outlines the complete automated workflow for deploying a web-based ticket booking application using Git, Docker, Jenkins, and Kubernetes.



The workflow automates code change detection, image building, testing, pushing to a registry, and final deployment and orchestration.



1\. Environment Setup (Where to Deploy)



The following environments/services are required to run this complete pipeline:



Tool



Purpose



Requirement



Git/GitHub



Version Control, SCM Trigger



A GitHub repository to host the code and trigger Jenkins builds via Webhooks.



Docker Hub



Image Registry



A Docker Hub account (e.g., mydevopsproject) for storing and retrieving container images.



Jenkins



CI/CD Server



A running Jenkins server (typically containerized or on a VM) with the Docker Pipeline and Kubernetes plugins installed.



Kubernetes



Orchestration



A running Kubernetes cluster (e.g., Minikube, GKE, EKS, or AKS) accessible to the Jenkins server via a kubeconfig file.



2\. Version Control and Branching (GitFlow)



The assignment requires the GitFlow branching strategy, which is designed for managing project releases.



Git Commands for Workflow



Initialize Git and Create Remote Repository



git init

git add .

git commit -m "Initial commit: Application and DevOps configurations"

git remote add origin <YOUR\_GITHUB\_REPO\_URL>

git push -u origin main





Establish Development Branch (develop)



\# Create and switch to the develop branch

git checkout -b develop 

git push -u origin develop





The Jenkins pipeline will be configured to monitor and trigger builds based on pushes to the develop branch.



Feature Development Cycle



\# 1. Start a new feature branch from develop

git checkout -b feature/new-user-auth develop 

\# ... code changes are made and committed ...



\# 2. Merge feature back to develop to trigger the CI/CD pipeline

git checkout develop

git merge --no-ff feature/new-user-auth

git push origin develop 





3\. Containerization (Dockerfile)



The Dockerfile defines the environment and application runtime, creating a standardized, immutable container image.



Instruction



Explanation



FROM node:20-alpine



Uses a lightweight Node.js base image for reduced size and security.



WORKDIR /usr/src/app



Sets the working directory inside the container.



COPY package\*.json ./



Copies dependency files first to leverage Docker's build cache layer.



RUN npm install



Installs application dependencies.



COPY . .



Copies the rest of the application code (server.js).



EXPOSE 3000



Exposes the application port.



CMD \[ "npm", "start" ]



Defines the command to run the application.



Local Test Commands



\# 1. Build the image locally

docker build -t mydevopsproject/ticket-app:local-test .



\# 2. Run the container locally (accessible at http://localhost:8080)

docker run -d -p 8080:3000 --name local-test-app mydevopsproject/ticket-app:local-test





4\. Continuous Integration and Delivery (Jenkins)



The Jenkinsfile (a Groovy script) automates the entire process, fulfilling the CI/CD requirements.



A. Jenkins Configuration Steps



Install Plugins: Install the Docker Pipeline and Kubernetes plugins.



Create Credentials (Required for Docker Hub \& K8s):



Docker Hub Credential: Create a Username with password credential.



ID: docker-hub-credentials



Username: Your Docker Hub ID.



Password: A Docker Hub Access Token (not your login password).



Kubernetes Credential: Create a Secret file credential.



ID: k8s-kubeconfig



File: Upload your cluster's kubeconfig file.



Configure Jenkins Job:



Create a new Pipeline item.



Under Build Triggers, check GitHub hook trigger for GITScm polling.



Under Pipeline Definition, select Pipeline script from SCM, specify the Jenkinsfile as the script path, and use \*/develop as the branch.



B. Pipeline Stages Summary (from Jenkinsfile)



Stage



Purpose



Pipeline Logic



Checkout Code



Fetches source code from Git.



(Automatic via SCM configuration)



Build Docker Image



Creates the image, tagged with the Git commit hash (FULL\_IMAGE\_TAG).



docker build -t ${FULL\_IMAGE\_TAG} .



Run Unit Tests



Executes mock tests to verify build integrity.



sh 'npm test'



Login and Push to Docker Hub



Secures access using credentials and pushes the image.



withCredentials block for secure docker login and docker push.



Deploy to Kubernetes



Updates the Kubernetes deployment with the new image tag.



withKubeConfig block to run sed (updates the image tag in YAML) and kubectl apply -f ... (triggers a rolling update).



5\. Deployment and Orchestration (Kubernetes)



The containerized application is deployed and managed by Kubernetes using two manifest files.



k8s-deployment.yaml



Component



Setting



Purpose



kind: Deployment



replicas: 3



Scalability: Ensures three pod replicas are running at all times. This can be scaled up or down using kubectl scale.



image



DOCKER\_IMAGE\_TAG\_PLACEHOLDER



Placeholder updated by Jenkins with the specific, verified image tag (mydevopsproject/ticket-app:<commit-hash>) during the CD stage.



imagePullPolicy



Always



Ensures Kubernetes pulls the newest image on every update, not relying on a local cache.



k8s-service.yaml



Component



Setting



Purpose



kind: Service



type: NodePort



Exposes the application externally (a simple method for testing/dev environments).



targetPort



3000



The internal port the Node.js app is listening on.



nodePort



30007



The static port on the host node where the service is reachable (e.g., http://<Node-IP>:30007).



Verification Commands



After the Jenkins pipeline completes the final stage, use these commands to verify the application is live:



\# 1. Check the Deployment status (should show 3/3 ready)

kubectl get deployment ticket-app-deployment



\# 2. View the Service details to get the external access port (NodePort)

kubectl describe service ticket-app-service



\# 3. Access the application (e.g., for Minikube)

minikube service ticket-app-service --url



