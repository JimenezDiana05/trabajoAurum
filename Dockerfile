FROM ghcr.io/eclipse-ee4j/glassfish:7.1.0

ENV JAVA_OPTS="-Xms128m -Xmx256m -XX:MaxMetaspaceSize=128m"

COPY dist/tranajo.war /deploy/tranajo.war

EXPOSE 8080