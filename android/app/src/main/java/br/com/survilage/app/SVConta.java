package br.com.survilage.app;

import android.os.CancellationSignal;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/** Entrada com a conta Google. O jogo recebe só o comprovante e troca por uma sessão no Supabase. */
@CapacitorPlugin(name = "SVConta")
public class SVConta extends Plugin {

    /** Identifica este aparelho para este aplicativo, para a regra de um aparelho por vez. */
    @PluginMethod
    public void id(PluginCall call) {
        String id = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        call.resolve(new JSObject().put("id", id == null ? "" : id));
    }

    @PluginMethod
    public void login(PluginCall call) {
        String clientId = call.getString("clientId");
        String nonce = call.getString("nonce");
        if (clientId == null || nonce == null) { call.reject("Faltam dados", "dados"); return; }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(
            getActivity(), request, new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential c = response.getCredential();
                    try {
                        if (!(c instanceof CustomCredential)) { call.reject("Resposta inesperada", "erro"); return; }
                        call.resolve(new JSObject().put("idToken", GoogleIdTokenCredential.createFrom(c.getData()).getIdToken()));
                    } catch (Exception e) {
                        call.reject("Resposta inesperada", "erro");
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    if (e instanceof GetCredentialCancellationException) call.reject("Cancelado", "cancelado");
                    else call.reject(String.valueOf(e.getMessage()), "erro");
                }
            }
        );
    }

    @PluginMethod
    public void logout(PluginCall call) {
        CredentialManager.create(getContext()).clearCredentialStateAsync(
            new ClearCredentialStateRequest(), new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override
                public void onResult(Void v) { call.resolve(); }

                @Override
                public void onError(ClearCredentialException e) { call.resolve(); }
            }
        );
    }
}
