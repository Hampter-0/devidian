package nl.devidian.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SignInPagesTest {

    private static final String SERVER = "https://devidian.example.com/login";
    private static final String START = "https://github.com/login/oauth/authorize?client_id=1";

    @Test
    public void staysInTheAppWhileSigningIn() {
        assertTrue(SignInPages.belongInApp(SERVER, START));
        assertTrue(SignInPages.belongInApp(SERVER, "https://github.com/login?client_id=1"));
        assertTrue(SignInPages.belongInApp(START, "https://github.com/password_reset"));
    }

    @Test
    public void opensOtherLinksInTheBrowser() {
        assertFalse(SignInPages.belongInApp(SERVER, "https://github.com/hampter/wheel"));
        assertFalse(SignInPages.belongInApp(START, "https://example.com"));
        assertFalse(SignInPages.belongInApp(SERVER, "http://github.com/login/oauth/authorize"));
        assertFalse(SignInPages.belongInApp(null, "mailto:jane.doe@example.com"));
    }
}
