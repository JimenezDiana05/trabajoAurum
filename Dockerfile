FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /workspace

COPY pom.xml .
COPY src ./src
COPY web ./web

RUN mvn -B verify

FROM ghcr.io/eclipse-ee4j/glassfish:7.1.0

ENV JAVA_OPTS="-Xms64m -Xmx192m -XX:MaxMetaspaceSize=128m -XX:MaxDirectMemorySize=64m -XX:+UseSerialGC"

COPY --from=build /workspace/target/tranajo.war /deploy/tranajo.war

EXPOSE 8080
