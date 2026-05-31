import "dotenv/config";
import { sendWhatsappTemplate } from "../../lib/whatsapp.js";

async function main() {
  console.log("==========================================");
  console.log("  WhatsApp Cloud API Hello World Test    ");
  console.log("==========================================\n");

  console.log("🚀 Sending default 'hello_world' template to '919909818663'...");

  const response = await sendWhatsappTemplate({
    to: "919909818663",
    templateName: "hello_world",
    languageCode: "en_US",
    components: [], // No parameters needed for default hello_world template
    instituteId: "54ea2cf9-0b4b-4f50-b01e-77ffa996dce4"
  });

  console.log("\n📡 Meta Cloud API Response:");
  console.log(response);

  if (response.sent) {
    console.log("\n🎉 SUCCESS! A WhatsApp message has been successfully delivered to your phone!");
  } else {
    console.log("\n❌ SEND FAILED. Reason:", response.reason);
  }
}

main().catch(err => {
  console.error("❌ Test Script failed:", err);
});
