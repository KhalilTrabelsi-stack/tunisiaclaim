# TunisiaClaim backend — Dockerfile RACINE pour Railway
# (Railway détecte le Dockerfile à la racine du dépôt ; le contexte est donc la racine,
#  d'où les chemins backend/... ci-dessous. Le backend/Dockerfile reste utilisé en local Docker Compose.)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY backend/pom.xml .
RUN mvn -q dependency:go-offline -B
COPY backend/src ./src
RUN mvn -q clean package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
RUN groupadd -r app && useradd -r -g app app
USER app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
