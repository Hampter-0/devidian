package nl.devidian.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import java.util.List;
import org.junit.Test;

public class ServerAddressTest {

    @Test
    public void triesTheSafeAddressFirst() {
        assertEquals(List.of("https://devidian.example.com"), ServerAddress.candidates(" devidian.example.com "));
    }

    @Test
    public void triesPlainHttpOnlyInsideTheNetwork() {
        assertEquals(
            List.of("https://192.168.1.20:3000", "http://192.168.1.20:3000"),
            ServerAddress.candidates("192.168.1.20:3000")
        );
        assertEquals(List.of("https://nas.local", "http://nas.local"), ServerAddress.candidates("nas.local"));
        assertEquals(List.of("https://172.40.0.1"), ServerAddress.candidates("172.40.0.1"));
        assertEquals(List.of("https://10.example.com"), ServerAddress.candidates("10.example.com"));
    }

    @Test
    public void keepsWhatWasTypedInFull() {
        assertEquals(List.of("http://example.com"), ServerAddress.candidates("HTTP://Example.com/projects/DEV?tab=1"));
    }

    @Test
    public void refusesWhatIsNoWebsite() {
        assertEquals(List.of(), ServerAddress.candidates(""));
        assertEquals(List.of(), ServerAddress.candidates("feed the hampter"));
        assertEquals(List.of(), ServerAddress.candidates("javascript://example.com"));
        assertNull(ServerAddress.originOf("file:///data"));
    }
}
