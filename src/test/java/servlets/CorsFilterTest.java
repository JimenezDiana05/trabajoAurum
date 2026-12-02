package servlets;

import filtros.CorsFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CorsFilterTest {
    private static final String WORKERS_ORIGIN =
            "https://trabajoaurum.didierperalta09.workers.dev";

    @Test
    void allowsWorkersOriginForPreflightWithCredentials() throws Exception {
        Map<String, String> headers = new HashMap<>();
        AtomicInteger status = new AtomicInteger();
        AtomicBoolean chainCalled = new AtomicBoolean();

        HttpServletRequest request = request(WORKERS_ORIGIN, "OPTIONS");
        HttpServletResponse response = response(headers, status);
        FilterChain chain = (ServletRequest req, ServletResponse res) ->
                chainCalled.set(true);

        new CorsFilter().doFilter(request, response, chain);

        assertEquals(WORKERS_ORIGIN, headers.get("Access-Control-Allow-Origin"));
        assertEquals("true", headers.get("Access-Control-Allow-Credentials"));
        assertEquals(HttpServletResponse.SC_NO_CONTENT, status.get());
        assertFalse(chainCalled.get());
    }

    @Test
    void doesNotAllowUnknownOrigins() throws Exception {
        Map<String, String> headers = new HashMap<>();
        AtomicInteger status = new AtomicInteger();
        AtomicBoolean chainCalled = new AtomicBoolean();

        HttpServletRequest request = request("https://untrusted.example", "GET");
        HttpServletResponse response = response(headers, status);
        FilterChain chain = (ServletRequest req, ServletResponse res) ->
                chainCalled.set(true);

        new CorsFilter().doFilter(request, response, chain);

        assertFalse(headers.containsKey("Access-Control-Allow-Origin"));
        assertEquals("GET, POST, PUT, PATCH, DELETE, OPTIONS",
                headers.get("Access-Control-Allow-Methods"));
        assertEquals(0, status.get());
        assertTrue(chainCalled.get());
    }

    @Test
    void allowsSameOriginRequestsWithoutAnOriginHeader() throws Exception {
        Map<String, String> headers = new HashMap<>();
        AtomicInteger status = new AtomicInteger();
        AtomicBoolean chainCalled = new AtomicBoolean();

        HttpServletRequest request = request(null, "GET");
        HttpServletResponse response = response(headers, status);
        FilterChain chain = (ServletRequest req, ServletResponse res) ->
                chainCalled.set(true);

        new CorsFilter().doFilter(request, response, chain);

        assertTrue(chainCalled.get());
        assertFalse(headers.containsKey("Access-Control-Allow-Origin"));
        assertEquals(0, status.get());
    }

    private HttpServletRequest request(String origin, String method) {
        return proxy(HttpServletRequest.class, (proxy, calledMethod, args) ->
                switch (calledMethod.getName()) {
                    case "getHeader" -> origin;
                    case "getMethod" -> method;
                    default -> defaultValue(calledMethod.getReturnType());
                });
    }

    private HttpServletResponse response(Map<String, String> headers, AtomicInteger status) {
        return proxy(HttpServletResponse.class, (proxy, calledMethod, args) -> {
            if ("setHeader".equals(calledMethod.getName())) {
                headers.put((String) args[0], (String) args[1]);
            } else if ("setStatus".equals(calledMethod.getName())) {
                status.set((Integer) args[0]);
            }
            return defaultValue(calledMethod.getReturnType());
        });
    }

    private <T> T proxy(Class<T> type, java.lang.reflect.InvocationHandler handler) {
        return type.cast(Proxy.newProxyInstance(
                type.getClassLoader(),
                new Class<?>[]{type},
                handler));
    }

    private Object defaultValue(Class<?> type) {
        if (!type.isPrimitive()) return null;
        if (type == boolean.class) return false;
        if (type == char.class) return '\0';
        return 0;
    }
}
