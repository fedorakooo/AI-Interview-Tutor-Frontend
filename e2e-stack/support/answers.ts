interface Answer {
  about: RegExp[];
  text: string;
}

/** Plausible answers to the topics of the Python template and of the job description. */
const ANSWERS: Answer[] = [
  {
    about: [/yourself|background|experience/i, /project|role|work on/i],
    text: "I have been a backend developer for four years. I write services in Python with FastAPI and PostgreSQL. My last project was an order service that takes about 300 requests per second, and I owned its API, database schema and tests.",
  },
  {
    about: [/mutab/i, /default arg/i, /alias|shared reference/i, /tuple/i],
    text: "Lists, dicts and sets are mutable, while tuples, strings and numbers are not. Two names can point to one list, so a change through one name is visible through the other. A mutable default argument is created once, when the function is defined, so all calls share it. I use None as the default and create the list inside.",
  },
  {
    about: [/dict/i, /hash/i, /\bset\b|\bsets\b/i, /lookup|complexity|O\(/i],
    text: "A dict and a set are hash tables, so a lookup takes O(1) on average, while a search in a list takes O(n). A key must be hashable: its hash must not change and must agree with equality. That is why a tuple of strings can be a key and a list cannot.",
  },
  {
    about: [/copy/i, /nested/i, /shallow|deep/i],
    text: "A shallow copy makes a new outer container with the same inner objects, so a change of a nested list is visible in both. copy.deepcopy copies the inner objects too, but it is slower. For simple records I prefer immutable data, such as frozen dataclasses, so I do not need copies.",
  },
  {
    about: [/generator|yield/i, /iterat/i, /memory|large file|lazy/i],
    text: "A generator produces values one at a time with yield and keeps its state between them, so a large file does not have to fit in memory. It can be read only once. A list is better when I need the length, an index or several passes.",
  },
  {
    about: [/decorator/i, /closure/i, /wraps/i],
    text: "A decorator takes a function and returns another one that adds behaviour, for example timing or retries. The inner function is a closure: it remembers the original function. I use functools.wraps to keep the name and the docstring, and one more level of functions when the decorator has parameters.",
  },
  {
    about: [/class|inherit/i, /protocol|abstract|interface/i, /composition/i, /duck/i],
    text: "I prefer composition to deep inheritance. A Protocol describes the methods that my code needs, and any class with these methods fits without inheriting from it. An abstract base class is checked at runtime when an object is created, while a Protocol is mostly checked by mypy. This makes it easy to replace a repository with a fake in tests.",
  },
  {
    about: [/dataclass/i, /__eq__|__init__|dunder|special method/i],
    text: "A dataclass generates __init__, __repr__ and __eq__ from the fields. With frozen=True the object cannot be changed and gets a hash. A mutable default needs field(default_factory=list). For data from outside I use pydantic, because it validates the values.",
  },
  {
    about: [/exception|error/i, /except|raise|try/i, /catch|handle/i],
    text: "I catch only the exceptions that I can handle, as close as possible to the place that knows what to do. A bare except hides bugs and even catches KeyboardInterrupt. I raise domain exceptions with 'raise ... from error' to keep the cause, and one handler at the border of the application logs them and turns them into HTTP answers.",
  },
  {
    about: [/context manager|\bwith\b statement|__enter__|__exit__/i, /resource|close|clean ?up|leak/i, /finally/i],
    text: "A context manager guarantees the clean-up: __exit__ runs after an exception too, like finally. I use it for files, locks, transactions and connections. For my own resource I write contextlib.contextmanager with try and finally around the yield, otherwise an exception would skip the clean-up.",
  },
  {
    about: [/GIL|thread/i, /process/i, /CPU/i],
    text: "In the usual build of CPython the GIL lets one thread run Python bytecode at a time. Threads still help with input and output, because the lock is released while they wait. For calculations I use processes, for example ProcessPoolExecutor, and pay for the transfer of data between them.",
  },
  {
    about: [/async|await|event loop|coroutine/i, /block/i, /gather|TaskGroup|concurren/i],
    text: "asyncio runs many coroutines on one thread and switches at await, so it suits many waiting requests. A blocking call, such as time.sleep or a synchronous driver, stops the whole event loop, so I move it to a thread with asyncio.to_thread. I run calls together with a TaskGroup and limit them with a semaphore and a timeout.",
  },
  {
    about: [/race|lock|deadlock/i, /shared state|synchroni/i],
    text: "A race appears when two workers read and then write the same value. I protect the smallest possible block with a lock, or let the database do it with a transaction. To avoid a deadlock I always take locks in the same order and set a timeout.",
  },
  {
    about: [/test/i, /mock|fake|stub/i, /fixture|pytest|parametri/i],
    text: "I test behaviour through the public interface with pytest. Fixtures prepare data, and parametrize covers the edge cases. I replace only the borders, such as an external API, with a fake, because many mocks tie a test to the implementation. The repository is tested against a real PostgreSQL in a container.",
  },
  {
    about: [/index/i, /slow quer|EXPLAIN|query plan/i, /SQL|Postgres|join/i],
    text: "I start with EXPLAIN ANALYZE to see whether the query scans the whole table. A B-tree index helps with equality, ranges and sorting, and the order of columns matters: equality first, then the range. Each index slows down writes, so I remove the unused ones. I also check for N+1 queries from the ORM.",
  },
  {
    about: [/transaction|isolation|ACID/i, /consisten|commit|rollback/i],
    text: "A transaction applies all changes or none of them. PostgreSQL uses read committed by default, so two transactions can overwrite each other. For a balance I use SELECT FOR UPDATE or an atomic UPDATE with a condition, and for harder rules the serializable level with a retry.",
  },
  {
    about: [/REST|\bAPI\b|endpoint/i, /idempoten|status code|HTTP/i, /version|pagination|contract/i],
    text: "I name resources with nouns and use the right status codes: 201 for a new object, 409 for a conflict, 422 for invalid data. GET, PUT and DELETE are idempotent. For a repeated POST the client sends an idempotency key, and the server returns the stored answer. Long lists use cursor pagination, and the contract is described in OpenAPI.",
  },
  {
    about: [/queue|Kafka|RabbitMQ|broker|message/i, /retry|dead letter|duplicate|deliver/i],
    text: "A queue separates the services and smooths peaks. Delivery is usually at least once, so a consumer must be idempotent: I store the id of a processed message in the same transaction as the result. Failed messages are retried with a growing pause and then go to a dead letter queue with an alert.",
  },
  {
    about: [/Docker|container|deploy/i, /CI|pipeline|Kubernetes/i],
    text: "I build a small image in several stages, run it as a user without root rights and pin the versions. The configuration comes from environment variables. The pipeline runs linters and tests, builds the image and applies migrations that are compatible with the previous version, so a rollback is safe.",
  },
  {
    about: [/log|metric|trac|monitor|observ/i, /incident|debug|production|latency/i],
    text: "I look at metrics first: the number of errors, the latency and the load. Then I find the slow request in the traces and read its logs by the request id. After the fix I add a test and an alert for the symptom that the users noticed.",
  },
  {
    about: [/security|inject|auth|token|password/i, /permission|vulnerab|secret/i],
    text: "I pass values to SQL as parameters, check the input at the border and check the rights on the server for each object. Passwords are stored with Argon2, access tokens live for a few minutes, and secrets come from a secret store and never appear in logs.",
  },
];

const FALLBACK =
  "I would start with the simplest solution that meets the requirements, write a test for the main case and the edge cases, and measure before I optimise. In my last project this showed that the slow part was a repeated database query and not the Python code.";

/** Choose an unused answer that has the most in common with the question. */
export function createAnswers() {
  const unused = new Set(ANSWERS);
  return (question: string): string => {
    let best: Answer | null = null;
    let bestScore = 0;
    for (const answer of unused) {
      const score = answer.about.filter((pattern) => pattern.test(question)).length;
      if (score > bestScore) [best, bestScore] = [answer, score];
    }
    if (!best) return FALLBACK;
    unused.delete(best);
    return best.text;
  };
}
