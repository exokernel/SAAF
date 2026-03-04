package lambda;

import com.amazonaws.services.lambda.runtime.Context;
import com.amazonaws.services.lambda.runtime.RequestHandler;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import saaf.Inspector;
import saaf.Response;
import java.util.HashMap;

/**
 * uwt.lambda_test::handleRequest
 *
 * @author Wes Lloyd
 * @author Robert Cordingly
 */
public class Hello implements RequestHandler<HashMap<String, Object>, HashMap<String, Object>> {

    /**
     * Lambda Function Handler
     *
     * @param request Hashmap containing request JSON attributes.
     * @param context
     * @return HashMap that Lambda will automatically convert into JSON.
     */
    public HashMap<String, Object> handleRequest(HashMap<String, Object> request, Context context) {

        // Collect initial data.
        Inspector inspector = new Inspector();
        inspector.inspectAll();

        // ****************START FUNCTION IMPLEMENTATION*************************
        // Get body which is nested as a parameter in the request when using a function
        // URL
        Object requestobj = request.get("body");
        if (requestobj != null) {
            String req = requestobj.toString();
            // Create a hash map from the body
            HashMap<String, String> map = new Gson().fromJson(req, new TypeToken<HashMap<String, String>>() {
            }.getType());
            // copy individual key value pairs from nested body to request obj
            request.put("name", map.get("name"));
        }

        // Add custom key/value attribute to SAAF's output. (OPTIONAL)
        inspector.addAttribute("message", "Hello " + request.get("name")
                + "! This is a custom attribute added as output from SAAF!");

        // Create and populate a separate response object for function output.
        // (OPTIONAL)
        Response response = new Response();
        response.setValue("Hello " + request.get("name")
                + "! This is from a response object!");
        try {
            Thread.sleep(5000);
        } catch (InterruptedException ie) {
            System.out.println("Interruption occurred while sleeping...");
        }

        inspector.consumeResponse(response);

        // ****************END FUNCTION IMPLEMENTATION***************************

        // Collect final information such as total runtime and cpu deltas.
        inspector.inspectAllDeltas();
        return inspector.finish();
    }
}
