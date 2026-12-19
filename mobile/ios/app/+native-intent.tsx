import {shareIngress} from "../src/share/ingress"
export function redirectSystemPath({path}:{path:string;initial:boolean}){
  // The app workspace owns this destination, including through login or reload.
  // Returning a root URL avoids relying on Expo Router to preserve query parameters.
  return shareIngress.accept(path)?"unibix:///":path
}
