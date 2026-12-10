module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/styles.css");
  eleventyConfig.addPassthroughCopy("src/theme.js");
  eleventyConfig.addPassthroughCopy("src/time-tips.js");
  eleventyConfig.addPassthroughCopy("src/form.js");
  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/break-fact.js");
  eleventyConfig.addPassthroughCopy("src/explore.js");

  return {
    dir: { input: "src", output: "_site", includes: "_includes" }
  };
};