pipeline {
    agent any

    environment {
        CI = 'true'
        PLAYWRIGHT_DOWNLOAD_CONNECTION_TIMEOUT = '120000'
    }

    options {
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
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
                script {
                    def chromiumCached = bat(
                        script: 'node -e "const fs = require(\'fs\'); const { chromium } = require(\'@playwright/test\'); (async () => { if (!fs.existsSync(chromium.executablePath())) process.exit(1); const b = await chromium.launch({ headless: true }); await b.close(); })().catch(() => process.exit(1));"',
                        returnStatus: true
                    ) == 0

                    if (chromiumCached) {
                        echo 'Playwright Chromium is already available in the Jenkins browser cache. Skipping installation.'
                    } else {
                        retry(3) {
                            try {
                                bat 'npx playwright install chromium'
                            } catch (err) {
                                echo "Playwright Chromium download failed: ${err.message}. Retrying after 10 seconds..."
                                sleep(time: 10, unit: 'SECONDS')
                                throw err
                            }
                        }
                    }
                }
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
