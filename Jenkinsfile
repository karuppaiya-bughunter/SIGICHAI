pipeline {
    agent any

    environment {
        CI = 'true'
    }

    options {
        disableConcurrentBuilds()
        timeout(time: 15, unit: 'MINUTES')
    }

    stages {
        stage('Checkout Source Code') {
            steps {
                checkout scm
            }
        }

        stage('Install Node.js Dependencies') {
            steps {
                bat 'where node && node --version && npm --version && npm ci'
            }
        }

        stage('Install Playwright Chromium Browser') {
            steps {
                bat 'npx playwright install chromium'
            }
        }

        stage('Run Playwright TypeScript Tests') {
            steps {
                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                    bat 'npm test'
                }
            }
        }

        stage('Generate Test Reports') {
            steps {
                script {
                    if (fileExists('playwright-report/index.html')) {
                        echo 'Playwright HTML report generated at playwright-report\\index.html'
                    } else {
                        error 'Playwright HTML report was not generated.'
                    }
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'playwright-report/**, test-results/**', allowEmptyArchive: true
        }
        success {
            echo 'Playwright TypeScript tests passed.'
        }
        failure {
            echo 'Playwright TypeScript tests failed. Check archived playwright-report and test-results artifacts.'
        }
    }
}
