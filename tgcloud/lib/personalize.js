// Optional per-user text personalizer, equivalent to the old
// App/Utils/PersonalizeText.php hook in the PHP version.
//
// Edit `make` to rewrite a random banana sentence for a specific user/chat.
export function make(userId, chatId, randomText) {
  return randomText;
}
