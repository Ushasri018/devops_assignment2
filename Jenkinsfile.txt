// Global environment variables for the pipeline
def dockerRepo = "mydevopsproject/ticket-app"
def k8sNamespace = "default"
def imageTag = "latest"

pipeline {
    agent any

    // Environment variables used within the pipeline stages
    environment {
        // JENKINS_CREDENTIAL_ID should map to a 'Username with password' credential in Jenkins
        // Username is Docker Hub ID, Password is the Docker Hub access token
        DOCKER_CREDENTIAL_ID = 'docker-hub-credentials'
        
        // KUBECONFIG_CREDENTIAL_ID should map to a 'Secret file' containing the kubeconfig
        KUBECONFIG_CREDENTIAL_ID = 'k8s-kubeconfig' 
        
        // Use the current Git commit hash as a unique image tag
        COMMIT_HASH = sh(returnStdout: true, script: 'git rev-parse --short HEAD').trim()
        
        // Set the full image tag
        FULL_IMAGE_TAG = "${dockerRepo}:${COMMIT_HASH}"
    }

    stages {
        stage('Checkout Code') {
            steps {
                // The pipeline automatically checks out the code from the SCM configured in the job
                echo "Source code checked out."
            }
        }

        stage('Build Docker Image') {
            steps {
                script {
                    echo "Building Docker image: ${FULL_IMAGE_TAG}"
                    
                    // Build the image using the current directory's Dockerfile
                    // --pull ensures we have the latest base images
                    sh "docker build -t ${FULL_IMAGE_TAG} ."
                }
            }
        }

        stage('Run Unit Tests') {
            steps {
                // Executes the 'test' script defined in package.json
                echo "Running application tests..."
                sh 'npm test'
            }
        }
        
        stage('Login and Push to Docker Hub') {
            steps {
                // Use the 'withCredentials' block to securely access Docker Hub credentials
                withCredentials([usernamePassword(credentialsId: env.DOCKER_CREDENTIAL_ID, passwordVariable: 'DOCKER_PASSWORD', usernameVariable: 'DOCKER_USERNAME')]) {
                    // Docker login using credentials from the environment block
                    sh "echo \$DOCKER_PASSWORD | docker login -u \$DOCKER_USERNAME --password-stdin"
                    
                    // Push the uniquely tagged image
                    echo "Pushing image to Docker Hub: ${FULL_IMAGE_TAG}"
                    sh "docker push ${FULL_IMAGE_TAG}"

                    // Tag and push the 'latest' tag for convenience
                    sh "docker tag ${FULL_IMAGE_TAG} ${dockerRepo}:latest"
                    sh "docker push ${dockerRepo}:latest"
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                script {
                    echo "Deploying to Kubernetes using image: ${FULL_IMAGE_TAG}"
                    
                    // Use 'withKubeConfig' to securely access the kubeconfig file
                    withKubeConfig([credentialsId: env.KUBECONFIG_CREDENTIAL_ID]) {
                        
                        // 1. Update the image in the Kubernetes Deployment manifest
                        // We use sed to replace a placeholder (DOCKER_IMAGE_TAG_PLACEHOLDER)
                        // with the actual image tag.
                        // Since Windows CMD might not have 'sed', the Jenkins agent must be Linux/Docker based
                        // for this line to execute successfully inside the pipeline step.
                        sh "sed -i 's|DOCKER_IMAGE_TAG_PLACEHOLDER|${FULL_IMAGE_TAG}|g' k8s-deployment.yaml"

                        // 2. Apply the Deployment and Service manifests.
                        // The 'kubectl apply' command handles both creation and updates.
                        sh "kubectl apply -f k8s-deployment.yaml -f k8s-service.yaml --namespace ${k8sNamespace}"
                        
                        // 3. Rollout status to wait for the deployment to complete
                        sh "kubectl rollout status deployment/ticket-app-deployment --namespace ${k8sNamespace}"
                    }
                    echo "Deployment completed successfully. Application is live!"
                }
            }
        }
    }
    
    post {
        always {
            // Clean up Docker images after the pipeline runs to save disk space
            sh "docker rmi ${FULL_IMAGE_TAG} || true"
            sh "docker rmi ${dockerRepo}:latest || true"
        }
    }
}
