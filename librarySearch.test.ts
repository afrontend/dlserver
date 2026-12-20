import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  LIBRARY_MODULES,
  UNREACHABLE_CODE,
  libraryListByModule,
  summarizeFailures,
  type LibrarySearchResult,
} from "./librarySearch";

type LibraryRegions = Record<string, Record<string, Record<string, string[]>>>;

const sorted = (names: string[]) => [...names].sort((a, b) => a.localeCompare(b, "ko"));

describe("LIBRARY_MODULES", () => {
  // dongnelibrary 를 올려 새 도서관이 생기면 여기서 실패한다
  it("모든 도서관에 지역 매핑이 있다 (없으면 scripts/build-library-regions.py)", () => {
    const regions: LibraryRegions = JSON.parse(readFileSync("src/data/libraryRegions.json", "utf8"));
    const mapped = new Set<string>();
    for (const sigungus of Object.values(regions))
      for (const modules of Object.values(sigungus))
        for (const [moduleName, names] of Object.entries(modules))
          names.forEach((name) => mapped.add(`${moduleName}|${name}`));

    const unmapped = LIBRARY_MODULES.flatMap((mod) =>
      mod.getLibraryNames().filter((name) => !mapped.has(`${mod.moduleName}|${name}`)).map((name) => `${mod.moduleName}: ${name}`),
    );
    expect(unmapped).toEqual([]);
  });
});

describe("libraryListByModule", () => {
  it("모듈 이름순으로 나열한다", () => {
    const names = libraryListByModule()
      .split("\n")
      .map((line) => line.split(":")[0]);
    expect(names).toEqual(sorted(names));
    expect(names).toHaveLength(LIBRARY_MODULES.length);
  });
});

describe("summarizeFailures", () => {
  const result = (moduleName: string | undefined, libraryName: string, code?: string): LibrarySearchResult => ({
    title: "책",
    libraryName,
    moduleName,
    totalBookCount: 0,
    booklist: [],
    error: { msg: "실패", code, libraryName },
  });

  it("접속할 수 없는 곳은 개수만 세고, 나머지 실패는 모듈별로 묶는다", () => {
    const ok: LibrarySearchResult = { title: "책", libraryName: "라", moduleName: "C", totalBookCount: 0, booklist: [] };
    expect(
      summarizeFailures([
        result("A", "가"),
        result("A", "나"),
        result("B", "다"),
        ok,
        result("D", "마", UNREACHABLE_CODE),
        result(undefined, "바"),
      ]),
    ).toEqual({
      failedCount: 5,
      unreachableCount: 1,
      byModule: [
        { module: "A", libraryName: "", failedInModule: 2 },
        { module: "B", libraryName: "다", failedInModule: 1 },
        { module: "", libraryName: "바", failedInModule: 1 },
      ],
    });
  });
});
