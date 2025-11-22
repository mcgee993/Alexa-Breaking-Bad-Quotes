const assert = require('assert');
const {
  GetRemoteDataHandler,
  quoteService,
  escapeForSpeech,
} = require('./index');

const originalFetch = quoteService.fetch;

const createResponseBuilder = () => {
  let speechText;
  let repromptText;
  return {
    speak(text) {
      speechText = text;
      return this;
    },
    reprompt(text) {
      repromptText = text;
      return this;
    },
    getResponse() {
      return {
        outputSpeech: speechText,
        reprompt: repromptText,
      };
    },
  };
};

const buildHandlerInput = (type = 'LaunchRequest') => ({
  requestEnvelope: {
    request: {
      type,
      intent: { name: 'GetRemoteDataIntent' },
    },
  },
  responseBuilder: createResponseBuilder(),
});

async function testEscapeForSpeech() {
  const unsafe = "<Walter> & Jesse's \"cook\"";
  const safe = escapeForSpeech(unsafe);
  assert.strictEqual(safe, '&lt;Walter&gt; &amp; Jesse&#39;s &quot;cook&quot;');
}

async function testHandlerSuccess() {
  quoteService.fetch = async () => JSON.stringify([
    { quote: 'I am the one who knocks & wins', author: 'Walter <White>' },
  ]);

  const response = await GetRemoteDataHandler.handle(buildHandlerInput());
  assert.ok(response.outputSpeech.includes('Walter &lt;White&gt; once said, I am the one who knocks &amp; wins'));
  assert.strictEqual(response.reprompt, 'Would you like to hear another quote?');
}

async function testHandlerFailureFallback() {
  quoteService.fetch = async () => { throw new Error('network fail'); };
  const response = await GetRemoteDataHandler.handle(buildHandlerInput());
  assert.ok(response.outputSpeech.startsWith('Sorry, I had trouble getting a quote right now.'));
  assert.strictEqual(response.reprompt, 'Would you like to hear another quote?');
}

async function run() {
  try {
    await testEscapeForSpeech();
    await testHandlerSuccess();
    await testHandlerFailureFallback();
    console.log('All tests passed');
  } catch (error) {
    console.error('Test failed:', error.message);
    process.exit(1);
  } finally {
    quoteService.fetch = originalFetch;
  }
}

run();
