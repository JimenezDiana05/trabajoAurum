FROM ghcr.io/eclipse-ee4j/glassfish:7.1.0

ENV JAVA_OPTS="-Xms64m -Xmx192m -XX:MaxMetaspaceSize=128m -XX:MaxDirectMemorySize=64m -XX:+UseSerialGC"

COPY dist/tranajo.war /deploy/tranajo.war

EXPOSE 8080