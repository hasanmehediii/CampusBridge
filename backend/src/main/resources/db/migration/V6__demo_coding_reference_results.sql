-- Reference solutions and their fixture outputs are separate from attempts and skill evidence.
CREATE TABLE demo_coding_references (
    question_id uuid PRIMARY KEY REFERENCES questions (id) ON DELETE CASCADE,
    language    varchar(20) NOT NULL CHECK (language = 'python3'),
    source      text NOT NULL CHECK (octet_length(source) BETWEEN 1 AND 32768)
);

CREATE TABLE demo_coding_case_results (
    case_id uuid PRIMARY KEY REFERENCES coding_cases (id) ON DELETE CASCADE,
    stdout  text NOT NULL CHECK (octet_length(stdout) <= 16384)
);
