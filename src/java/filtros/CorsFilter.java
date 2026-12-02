
package filtros;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Set;

@WebFilter("/*")
public class CorsFilter implements Filter {
    private static final Set<String> ALLOWED_ORIGINS = Set.of(
            "https://trabajoaurum.pages.dev",
            "https://trabajoaurum.didierperalta09.workers.dev",
            "http://localhost:4200",
            "http://127.0.0.1:4200");

    @Override
    public void init(FilterConfig filterConfig)
            throws ServletException {
    }

    @Override
    public void doFilter(ServletRequest request,
            ServletResponse response,
            FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;

        String origen = req.getHeader("Origin");

        if (origen != null && ALLOWED_ORIGINS.contains(origen)) {
            res.setHeader("Access-Control-Allow-Origin", origen);
            res.setHeader("Access-Control-Allow-Credentials", "true");
        }

        res.setHeader("Vary", "Origin");

        res.setHeader("Access-Control-Allow-Methods",
                "GET, POST, PUT, PATCH, DELETE, OPTIONS");

        res.setHeader("Access-Control-Allow-Headers",
                "Content-Type, Authorization");

        res.setHeader("Access-Control-Max-Age", "86400");

        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
            res.setStatus(HttpServletResponse.SC_NO_CONTENT);
            return;
        }

        chain.doFilter(request, response);
    }

    @Override
    public void destroy() {
    }
}
